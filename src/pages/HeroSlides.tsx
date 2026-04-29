import { useEffect, useMemo, useState } from 'react';
import { addDoc, collection, deleteDoc, doc, getDocs, updateDoc } from 'firebase/firestore';
import { Check, Edit, Eye, EyeOff, Image as ImageIcon, Images, Plus, Trash2, Upload, X } from 'lucide-react';
import { db } from '../firebase/config';
import { uploadImageToCloudinary } from '../lib/cloudinary';
import { sortHeroSlides } from '../lib/heroSlides';
import { HeroSlide } from '../lib/types';

const initialFormData = {
  eyebrow: '',
  title: '',
  description: '',
  altText: '',
  image: '',
  sortOrder: 1,
  isActive: true,
};

export default function HeroSlides() {
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingSlide, setEditingSlide] = useState<HeroSlide | null>(null);
  const [formData, setFormData] = useState(initialFormData);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    void fetchSlides();
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const previewImage = useMemo(() => previewUrl || formData.image, [formData.image, previewUrl]);
  const activeSlidesCount = slides.filter((slide) => slide.isActive !== false).length;

  const resetPreview = (nextPreview = '') => {
    setPreviewUrl((currentPreview) => {
      if (currentPreview.startsWith('blob:')) {
        URL.revokeObjectURL(currentPreview);
      }

      return nextPreview;
    });
  };

  const resetForm = () => {
    setEditingSlide(null);
    setFormData({
      ...initialFormData,
      sortOrder: slides.length + 1,
    });
    setSelectedImageFile(null);
    setSaveError('');
    resetPreview('');
  };

  const fetchSlides = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'heroSlides'));
      const nextSlides = sortHeroSlides(
        snapshot.docs.map((slideDoc) => ({
          id: slideDoc.id,
          ...slideDoc.data(),
          createdAt: slideDoc.data().createdAt?.toDate?.(),
          updatedAt: slideDoc.data().updatedAt?.toDate?.(),
        })) as HeroSlide[]
      );

      setSlides(nextSlides);
    } catch (error) {
      console.error('Error loading hero slides:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target;
    const inputType = event.target instanceof HTMLInputElement ? event.target.type : '';
    const checked = event.target instanceof HTMLInputElement ? event.target.checked : false;

    setFormData((currentFormData) => ({
      ...currentFormData,
      [name]:
        inputType === 'checkbox'
          ? checked
          : name === 'sortOrder'
            ? Math.max(0, parseInt(value, 10) || 0)
            : value,
    }));
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setSelectedImageFile(file);

    if (!file) {
      resetPreview(formData.image);
      return;
    }

    resetPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setSaveError('');

    try {
      let image = formData.image;
      let imagePublicId = editingSlide?.imagePublicId ?? '';
      let imageAssetId = editingSlide?.imageAssetId ?? '';

      if (selectedImageFile) {
        const uploadedImage = await uploadImageToCloudinary(selectedImageFile);
        image = uploadedImage.image;
        imagePublicId = uploadedImage.imagePublicId;
        imageAssetId = uploadedImage.imageAssetId;
      }

      if (!image) {
        throw new Error('Slide image is required.');
      }

      const slideData = {
        eyebrow: formData.eyebrow.trim(),
        title: formData.title.trim(),
        description: formData.description.trim(),
        altText: formData.altText.trim() || formData.title.trim(),
        image,
        imagePublicId,
        imageAssetId,
        sortOrder: formData.sortOrder,
        isActive: formData.isActive,
        updatedAt: new Date(),
      };

      if (editingSlide) {
        await updateDoc(doc(db, 'heroSlides', editingSlide.id), slideData);
      } else {
        await addDoc(collection(db, 'heroSlides'), {
          ...slideData,
          createdAt: new Date(),
        });
      }

      setShowModal(false);
      resetForm();
      await fetchSlides();
    } catch (error) {
      console.error('Error saving hero slide:', error);
      setSaveError('Could not save the slide. Check the image upload settings and try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (slide: HeroSlide) => {
    setEditingSlide(slide);
    setSelectedImageFile(null);
    setSaveError('');
    setFormData({
      eyebrow: slide.eyebrow ?? '',
      title: slide.title,
      description: slide.description ?? '',
      altText: slide.altText ?? '',
      image: slide.image,
      sortOrder: slide.sortOrder,
      isActive: slide.isActive !== false,
    });
    resetPreview(slide.image);
    setShowModal(true);
  };

  const handleDelete = async (slide: HeroSlide) => {
    if (!window.confirm(`Delete the slide "${slide.title}"?`)) {
      return;
    }

    try {
      await deleteDoc(doc(db, 'heroSlides', slide.id));
      await fetchSlides();
    } catch (error) {
      console.error('Error deleting hero slide:', error);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Home Carousel</h1>
          <p className="text-gray-600">Manage the slides shown in the storefront hero section.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white transition hover:bg-blue-700"
        >
          <Plus className="h-5 w-5" />
          Add Slide
        </button>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
          <p className="text-sm font-medium text-gray-500">Total Slides</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">{slides.length}</p>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
          <p className="text-sm font-medium text-gray-500">Active on Home</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">{activeSlidesCount}</p>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
          <p className="text-sm font-medium text-gray-500">Heads Up</p>
          <p className="mt-2 text-sm leading-6 text-gray-600">
            Deleting a slide removes it from Firestore only. Cloudinary asset deletion still needs a
            signed server-side request.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-b-2 border-blue-600" />
        </div>
      ) : slides.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <Images className="mx-auto mb-4 h-14 w-14 text-gray-300" />
          <h2 className="text-xl font-semibold text-gray-900">No hero slides yet</h2>
          <p className="mt-2 text-gray-500">
            Add a few polished images here and they will rotate automatically on the storefront.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          {slides.map((slide) => (
            <article
              key={slide.id}
              className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-gray-200"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-gray-100">
                <img
                  src={slide.image}
                  alt={slide.altText || slide.title}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                <div className="absolute left-4 top-4 flex items-center gap-2">
                  <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-gray-900">
                    Order {slide.sortOrder}
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      slide.isActive !== false
                        ? 'bg-emerald-500/90 text-white'
                        : 'bg-gray-900/70 text-white'
                    }`}
                  >
                    {slide.isActive !== false ? 'Active' : 'Hidden'}
                  </span>
                </div>
                <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                  {slide.eyebrow && (
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.24em] text-blue-200">
                      {slide.eyebrow}
                    </p>
                  )}
                  <h2 className="max-w-xl text-2xl font-semibold">{slide.title}</h2>
                  {slide.description && (
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-white/80">{slide.description}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-gray-900">
                    Alt text: {slide.altText || slide.title}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    Updated {slide.updatedAt?.toLocaleDateString() || 'recently'}
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleEdit(slide)}
                    className="flex items-center gap-2 rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-200"
                  >
                    <Edit className="h-4 w-4" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(slide)}
                    className="flex items-center gap-2 rounded-lg bg-red-50 px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b p-6">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {editingSlide ? 'Edit Slide' : 'Add Hero Slide'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Upload an image and choose how it should appear in the storefront carousel.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="rounded-lg p-2 transition hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="grid gap-6 p-6 lg:grid-cols-[1.1fr,0.9fr]">
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Eyebrow</label>
                  <input
                    type="text"
                    name="eyebrow"
                    value={formData.eyebrow}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., New arrival"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Title</label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    required
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., Premium Accessories That Sell Fast"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Description</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={4}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                    placeholder="Short supporting text for the slide overlay."
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Alt Text</label>
                  <input
                    type="text"
                    name="altText"
                    value={formData.altText}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                    placeholder="Describe the image for accessibility"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">Sort Order</label>
                    <input
                      type="number"
                      name="sortOrder"
                      value={formData.sortOrder}
                      onChange={handleInputChange}
                      min="0"
                      className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <label className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
                    <input
                      type="checkbox"
                      name="isActive"
                      checked={formData.isActive}
                      onChange={handleInputChange}
                      className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    <div>
                      <p className="text-sm font-medium text-gray-900">Show on home</p>
                      <p className="text-xs text-gray-500">
                        {formData.isActive ? 'Visible in the carousel' : 'Saved but hidden'}
                      </p>
                    </div>
                    {formData.isActive ? (
                      <Eye className="ml-auto h-4 w-4 text-emerald-600" />
                    ) : (
                      <EyeOff className="ml-auto h-4 w-4 text-gray-400" />
                    )}
                  </label>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Slide Image</label>
                  <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-gray-300 px-4 py-3 transition hover:border-blue-400 hover:bg-blue-50/40">
                    <Upload className="h-5 w-5 text-blue-600" />
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">
                        {selectedImageFile ? selectedImageFile.name : 'Upload a carousel image'}
                      </p>
                      <p className="text-sm text-gray-500">
                        Wide images work best. Cloudinary handles the upload.
                      </p>
                    </div>
                    <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                  </label>
                </div>

                {saveError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {saveError}
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <p className="text-sm font-medium text-gray-700">Preview</p>
                <div className="overflow-hidden rounded-[2rem] bg-gray-900 shadow-2xl">
                  <div className="relative aspect-[4/3] overflow-hidden">
                    {previewImage ? (
                      <img
                        src={previewImage}
                        alt={formData.altText || formData.title || 'Slide preview'}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gray-800 text-gray-500">
                        <ImageIcon className="h-12 w-12" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                      {formData.eyebrow && (
                        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.24em] text-blue-200">
                          {formData.eyebrow}
                        </p>
                      )}
                      <h3 className="text-2xl font-semibold">
                        {formData.title || 'Your slide title'}
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-white/75">
                        {formData.description || 'Add a short description to make the carousel feel more editorial and polished.'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-gray-50 p-4 text-sm text-gray-600">
                  <p className="font-medium text-gray-900">Tips for a cleaner carousel</p>
                  <p className="mt-2 leading-6">
                    Use bright, wide images with a clear subject. Keeping overlay text short makes the home
                    page feel more premium.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 lg:col-span-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-gray-700 transition hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white transition hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? (
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  ) : (
                    <Check className="h-5 w-5" />
                  )}
                  {editingSlide ? 'Update Slide' : 'Create Slide'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
