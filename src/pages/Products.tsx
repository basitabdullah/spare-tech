// filepath: src/pages/Products.tsx
import { useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Check, Edit, Image as ImageIcon, Package, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { db } from '../firebase/config';
import { uploadImageToCloudinary } from '../lib/cloudinary';
import {
  CATEGORY_ICON_OPTIONS,
  DEFAULT_CATEGORY_ICON_KEY,
  getCategoryIconOption,
  getDefaultCategoryIconKey,
} from '../lib/categoryIconOptions';
import { formatCurrency } from '../lib/currency';
import {
  findProductCategoryByName,
  getProductCategoryId,
  getUniqueProductCategories,
  normalizeProductCategory,
} from '../lib/productCategories';
import { Product, ProductCategory } from '../lib/types';

const initialFormData = {
  productCode: '',
  name: '',
  category: '',
  actualPrice: 0,
  sellingPrice: 0,
  image: '',
  discountPercentage: 0,
};

function getDiscountPercentage(actualPrice: number, sellingPrice: number) {
  if (actualPrice <= 0) {
    return 0;
  }

  return Math.max(0, Math.round(((actualPrice - sellingPrice) / actualPrice) * 100));
}

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(initialFormData);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [selectedCategoryIconKey, setSelectedCategoryIconKey] = useState(DEFAULT_CATEGORY_ICON_KEY);
  const [isCategoryIconDirty, setIsCategoryIconDirty] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    void fetchProducts();
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const previewImage = useMemo(() => previewUrl || formData.image, [formData.image, previewUrl]);
  const matchedCategory = useMemo(
    () => findProductCategoryByName(categories, formData.category),
    [categories, formData.category]
  );
  const existingCategories = useMemo(
    () => getUniqueProductCategories(products, categories),
    [categories, products]
  );
  const categoryIconKey = useMemo(() => {
    if (matchedCategory?.iconKey && !isCategoryIconDirty) {
      return matchedCategory.iconKey;
    }

    return selectedCategoryIconKey || getDefaultCategoryIconKey(formData.category);
  }, [formData.category, isCategoryIconDirty, matchedCategory, selectedCategoryIconKey]);
  const selectedCategoryIcon = useMemo(
    () =>
      getCategoryIconOption(categoryIconKey) ??
      getCategoryIconOption(getDefaultCategoryIconKey(formData.category)),
    [categoryIconKey, formData.category]
  );
  const SelectedCategoryIcon = selectedCategoryIcon?.Icon;
  const categoryLabel = normalizeProductCategory(formData.category) || 'New category';

  const resetImagePreview = (nextPreview = '') => {
    setPreviewUrl((currentPreview) => {
      if (currentPreview.startsWith('blob:')) {
        URL.revokeObjectURL(currentPreview);
      }

      return nextPreview;
    });
  };

  const resetForm = () => {
    setFormData(initialFormData);
    setEditingProduct(null);
    setSelectedImageFile(null);
    setSelectedCategoryIconKey(DEFAULT_CATEGORY_ICON_KEY);
    setIsCategoryIconDirty(false);
    setSaveError('');
    resetImagePreview('');
  };

  const fetchProducts = async () => {
    try {
      const productsQuery = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
      const categoriesQuery = query(collection(db, 'categories'), orderBy('name'));
      const [productsSnapshot, categoriesSnapshot] = await Promise.all([
        getDocs(productsQuery),
        getDocs(categoriesQuery),
      ]);
      const productsData = productsSnapshot.docs.map((productDoc) => ({
        id: productDoc.id,
        ...productDoc.data(),
        createdAt: productDoc.data().createdAt?.toDate?.(),
        updatedAt: productDoc.data().updatedAt?.toDate?.(),
      })) as Product[];
      const categoriesData = categoriesSnapshot.docs.map((categoryDoc) => ({
        id: categoryDoc.id,
        ...categoryDoc.data(),
        createdAt: categoryDoc.data().createdAt?.toDate?.(),
        updatedAt: categoryDoc.data().updatedAt?.toDate?.(),
      })) as ProductCategory[];

      setProducts(productsData);
      setCategories(categoriesData);
    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const numericFields = new Set(['actualPrice', 'sellingPrice']);
    const isCategoryField = name === 'category';

    setFormData((prev) => {
      const nextValue = numericFields.has(name) ? parseFloat(value) || 0 : value;
      const updated = { ...prev, [name]: nextValue } as typeof initialFormData;

      if (name === 'actualPrice' || name === 'sellingPrice') {
        updated.discountPercentage = getDiscountPercentage(updated.actualPrice, updated.sellingPrice);
      }

      return updated;
    });

    if (isCategoryField) {
      const existingCategory = findProductCategoryByName(categories, value);

      if (existingCategory?.iconKey) {
        setSelectedCategoryIconKey(existingCategory.iconKey);
        setIsCategoryIconDirty(false);
        return;
      }

      if (!isCategoryIconDirty) {
        setSelectedCategoryIconKey(getDefaultCategoryIconKey(value));
      }
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setSelectedImageFile(file);

    if (!file) {
      resetImagePreview(formData.image);
      return;
    }

    resetImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveError('');

    try {
      let image = formData.image;
      let imagePath = editingProduct?.imagePath ?? '';
      let imagePublicId = editingProduct?.imagePublicId ?? '';
      let imageAssetId = editingProduct?.imageAssetId ?? '';
      const categoryName = formData.category.trim();
      const categoryId = getProductCategoryId(categoryName);
      const existingCategory = findProductCategoryByName(categories, categoryName);
      const iconKey =
        existingCategory?.iconKey && !isCategoryIconDirty
          ? existingCategory.iconKey
          : selectedCategoryIconKey || getDefaultCategoryIconKey(categoryName);

      if (!categoryId) {
        throw new Error('Category name is required.');
      }

      if (selectedImageFile) {
        const uploadedImage = await uploadImageToCloudinary(selectedImageFile);
        image = uploadedImage.image;
        imagePath = '';
        imagePublicId = uploadedImage.imagePublicId;
        imageAssetId = uploadedImage.imageAssetId;
      }

      await setDoc(
        doc(db, 'categories', categoryId),
        {
          name: categoryName,
          iconKey,
          ...(existingCategory?.createdAt ? {} : { createdAt: new Date() }),
          updatedAt: new Date(),
        },
        { merge: true }
      );

      const productData = {
        productCode: formData.productCode.trim(),
        name: formData.name.trim(),
        category: categoryName,
        actualPrice: formData.actualPrice,
        sellingPrice: formData.sellingPrice,
        price: formData.sellingPrice,
        image,
        imagePath,
        imagePublicId,
        imageAssetId,
        discountPercentage: getDiscountPercentage(formData.actualPrice, formData.sellingPrice),
        updatedAt: new Date(),
      };

      if (editingProduct) {
        await updateDoc(doc(db, 'products', editingProduct.id), productData);
      } else {
        await addDoc(collection(db, 'products'), {
          ...productData,
          createdAt: new Date(),
        });
      }

      setShowModal(false);
      resetForm();
      await fetchProducts();
    } catch (error) {
      console.error('Error saving product:', error);
      setSaveError('Could not save the product. Check the image upload settings and try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (product: Product) => {
    const existingCategory = findProductCategoryByName(categories, product.category);
    const nextCategoryIconKey =
      existingCategory?.iconKey ||
      getDefaultCategoryIconKey(product.category || product.name || product.productCode);

    setEditingProduct(product);
    setSelectedImageFile(null);
    setSelectedCategoryIconKey(nextCategoryIconKey);
    setIsCategoryIconDirty(false);
    setSaveError('');
    setFormData({
      productCode: product.productCode,
      name: product.name,
      category: product.category ?? '',
      actualPrice: product.actualPrice,
      sellingPrice: product.sellingPrice,
      image: product.image,
      discountPercentage: product.discountPercentage,
    });
    resetImagePreview(product.image);
    setShowModal(true);
  };

  const handleDelete = async (product: Product) => {
    if (!window.confirm('Are you sure you want to delete this product?')) {
      return;
    }

    try {
      // Cloudinary asset deletion requires a signed server-side request.
      await deleteDoc(doc(db, 'products', product.id));
      await fetchProducts();
    } catch (error) {
      console.error('Error deleting product:', error);
    }
  };

  const filteredProducts = products.filter(
    (product) =>
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.productCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.category?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-4 sm:p-6">
      <div className="mb-6 flex flex-col items-stretch justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Products</h1>
          <p className="text-sm text-gray-600 sm:text-base">Manage your product inventory</p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white transition hover:bg-blue-700 sm:w-auto"
        >
          <Plus className="h-5 w-5" />
          Add Product
        </button>
      </div>

      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Search name, code, or category..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="min-h-[44px] w-full rounded-lg border border-gray-300 py-3 pl-10 pr-4 text-base outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {loading ? (
        <div className="py-12 text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-b-2 border-blue-600" />
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="py-12 text-center">
          <Package className="mx-auto mb-4 h-16 w-16 text-gray-300" />
          <p className="text-gray-500">No products found</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((product) => (
            <div
              key={product.id}
              className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md"
            >
              <div className="relative aspect-square w-full flex-shrink-0 overflow-hidden bg-gray-100">
                {product.image ? (
                  <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <ImageIcon className="h-10 w-10 text-gray-300 sm:h-12 sm:w-12" />
                  </div>
                )}
                {product.discountPercentage > 0 && (
                  <span className="absolute right-2 top-2 rounded bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white sm:px-2 sm:py-1 sm:text-xs">
                    {product.discountPercentage}% OFF
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col p-3 sm:p-4">
                {product.category && (
                  <p className="mb-1 truncate text-[10px] font-semibold uppercase tracking-wide text-blue-600 sm:text-xs">
                    {product.category}
                  </p>
                )}
                <p className="mb-1 truncate text-[11px] text-gray-500 sm:text-xs">{product.productCode}</p>
                <h3 className="mb-2 line-clamp-2 text-sm font-semibold text-gray-900 sm:text-base">
                  {product.name}
                </h3>
                <div className="mb-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="text-base font-bold text-blue-600 sm:text-lg">
                    {formatCurrency(product.sellingPrice)}
                  </span>
                  {product.discountPercentage > 0 && (
                    <span className="text-xs text-gray-400 line-through sm:text-sm">
                      {formatCurrency(product.actualPrice)}
                    </span>
                  )}
                </div>

                <div className="mt-auto flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleEdit(product)}
                    className="flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-lg bg-gray-100 px-2 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-200"
                  >
                    <Edit className="h-4 w-4 flex-shrink-0" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${product.name}`}
                    onClick={() => void handleDelete(product)}
                    className="flex min-h-[44px] min-w-[44px] flex-shrink-0 items-center justify-center rounded-lg bg-red-50 px-2.5 py-2 text-red-600 transition hover:bg-red-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4">
          <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white p-4 sm:p-6">
              <h2 className="text-lg font-bold text-gray-900 sm:text-xl">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg transition hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-4 sm:p-6">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Product Code</label>
                <input
                  type="text"
                  name="productCode"
                  value={formData.productCode}
                  onChange={handleInputChange}
                  required
                  className="min-h-[44px] w-full rounded-lg border border-gray-300 px-4 py-2.5 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., PRD-001"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Product Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  className="min-h-[44px] w-full rounded-lg border border-gray-300 px-4 py-2.5 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Laptop Stand"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Category</label>
                <input
                  type="text"
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  list="product-category-suggestions"
                  required
                  className="min-h-[44px] w-full rounded-lg border border-gray-300 px-4 py-2.5 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Cables, Cases, Displays"
                />
                <datalist id="product-category-suggestions">
                  {existingCategories.map((category) => (
                    <option key={category} value={category} />
                  ))}
                </datalist>
                <p className="mt-2 text-xs text-gray-500">
                  Type any category name. Existing categories will appear as suggestions.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Category Icon</label>
                <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 sm:p-4">
                  <div className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm">
                    <div className="flex-shrink-0 rounded-2xl bg-blue-50 p-3 text-blue-600">
                      {SelectedCategoryIcon ? <SelectedCategoryIcon style={{ fontSize: 28 }} /> : null}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-gray-900">
                        {selectedCategoryIcon?.label || 'Category icon'}
                      </p>
                      <p className="break-words text-xs text-gray-500 sm:text-sm">
                        Shared across all products in {categoryLabel}.
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 max-h-60 overflow-y-auto rounded-xl border border-gray-200 bg-white p-2 sm:max-h-72">
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {CATEGORY_ICON_OPTIONS.map((option) => {
                        const isSelected = categoryIconKey === option.key;

                        return (
                          <button
                            key={option.key}
                            type="button"
                            onClick={() => {
                              setSelectedCategoryIconKey(option.key);
                              setIsCategoryIconDirty(true);
                            }}
                            className={`min-h-[44px] rounded-xl border px-2 py-2.5 text-center transition ${
                              isSelected
                                ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-sm'
                                : 'border-gray-200 bg-white text-gray-600 hover:border-blue-300 hover:bg-blue-50/50'
                            }`}
                            title={option.label}
                          >
                            <div className="flex justify-center">
                              <option.Icon style={{ fontSize: 24 }} />
                            </div>
                            <p className="mt-1.5 truncate text-[11px] font-medium">{option.label}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <p className="mt-2 text-xs text-gray-500">
                  Pick one of the built-in MUI icons after entering the category name.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Actual Price (₹)</label>
                  <input
                    type="number"
                    name="actualPrice"
                    value={formData.actualPrice || ''}
                    onChange={handleInputChange}
                    required
                    min="0"
                    step="0.01"
                    className="min-h-[44px] w-full rounded-lg border border-gray-300 px-4 py-2.5 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Selling Price (₹)</label>
                  <input
                    type="number"
                    name="sellingPrice"
                    value={formData.sellingPrice || ''}
                    onChange={handleInputChange}
                    required
                    min="0"
                    step="0.01"
                    className="min-h-[44px] w-full rounded-lg border border-gray-300 px-4 py-2.5 text-base outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Product Image</label>
                <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border border-dashed border-gray-300 px-4 py-3 transition hover:border-blue-400 hover:bg-blue-50/40">
                  <Upload className="h-5 w-5 flex-shrink-0 text-blue-600" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-900 sm:text-base">
                      {selectedImageFile ? selectedImageFile.name : 'Upload an image file'}
                    </p>
                    <p className="text-xs text-gray-500 sm:text-sm">PNG, JPG, WEBP and other image formats are supported.</p>
                  </div>
                  <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                </label>
              </div>

              {saveError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {saveError}
                </div>
              )}

              {formData.name && (
                <div className="rounded-lg bg-gray-50 p-4">
                  <p className="mb-2 text-sm font-medium text-gray-700">Preview</p>
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg bg-gray-200">
                      {previewImage ? (
                        <img src={previewImage} alt="Preview" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <ImageIcon className="h-6 w-6 text-gray-400" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      {formData.category && (
                        <p className="truncate text-xs font-semibold uppercase tracking-wide text-blue-600">
                          {formData.category}
                        </p>
                      )}
                      <p className="truncate font-medium text-gray-900">{formData.productCode || 'Code'}</p>
                      <p className="truncate text-gray-600">{formData.name}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="font-bold text-blue-600">
                          {formatCurrency(formData.sellingPrice || 0)}
                        </span>
                        {formData.actualPrice > 0 && formData.sellingPrice < formData.actualPrice && (
                          <span className="text-sm text-gray-400 line-through">
                            {formatCurrency(formData.actualPrice)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 pt-4 sm:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="min-h-[44px] flex-1 rounded-lg border border-gray-300 px-4 py-2.5 font-medium text-gray-700 transition hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? (
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  ) : (
                    <Check className="h-5 w-5" />
                  )}
                  {editingProduct ? 'Update' : 'Create'} Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
