
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Package,
  Pencil,
  Trash2,
  Filter,
  X,
  RefreshCw,
} from "lucide-react";
import {
  closeAlert,
  confirmDelete,
  extractApiErrorMessage,
  isAuthStatus,
  showAuthErrorAlert,
  showErrorAlert,
  showLoadingAlert,
  showSuccessAlert,
  showWarningAlert,
} from "@/lib/admin-alerts";
import ImageUploadField from "@/components/admin/ImageUploadField";
import { getProductDiscountInfo } from "@/lib/discount";

type Category = {
  id: string;
  name: string;
  image_url?: string | null;
};

type Product = {
  id: string;
  name: string;
  category_id: string;
  category?: Category;
  brand?: string;
  description?: string;
  image_url?: string | null;
  secondary_img_url?: string | null;
  price: number | string;
  discount_percentage?: number | string;
  stock: number;
  unit: string;
};

type ProductForm = {
  name: string;
  category_id: string;
  brand: string;
  description: string;
  image_url: string;
  secondary_img_url: string;
  price: string;
  discount_percentage: string;
  stock: string;
  unit: string;
};

const emptyForm: ProductForm = {
  name: "",
  category_id: "",
  brand: "",
  description: "",
  image_url: "",
  secondary_img_url: "",
  price: "",
  discount_percentage: "0",
  stock: "",
  unit: "kg",
};

async function getErrorMessage(response: Response) {
  try {
    const data = await response.json();
    return extractApiErrorMessage(data, "Something went wrong.");
  } catch {
    return "Something went wrong.";
  }
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [mainImageFile, setMainImageFile] = useState<File | null>(null);
  const [secondaryImageFile, setSecondaryImageFile] = useState<File | null>(
    null,
  );
  const [removeMainImage, setRemoveMainImage] = useState(false);
  const [removeSecondaryImage, setRemoveSecondaryImage] = useState(false);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);

      const [productResponse, categoryResponse] = await Promise.all([
        fetch("/api/admin/products", { cache: "no-store" }),
        fetch("/api/categories", { cache: "no-store" }),
      ]);

      if (!productResponse.ok) {
        const message = await getErrorMessage(productResponse);
        if (isAuthStatus(productResponse.status)) {
          await showAuthErrorAlert(message, productResponse.status);
        } else {
          await showErrorAlert("Failed to Load Products", message);
        }
        return;
      }

      if (!categoryResponse.ok) {
        const message = await getErrorMessage(categoryResponse);
        if (isAuthStatus(categoryResponse.status)) {
          await showAuthErrorAlert(message, categoryResponse.status);
        } else {
          await showErrorAlert("Failed to Load Categories", message);
        }
        return;
      }

      const productData = await productResponse.json();
      const categoryData = await categoryResponse.json();

      setProducts(Array.isArray(productData) ? productData : []);
      setCategories(Array.isArray(categoryData) ? categoryData : []);
    } catch (err) {
      await showErrorAlert(
        "Request Failed",
        err instanceof Error ? err.message : "Failed to load data.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        (product.brand || "").toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        categoryFilter === "All" ||
        product.category_id === categoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [products, search, categoryFilter]);

  const inStockCount = products.filter((p) => p.stock > 0).length;
  const outOfStockCount = products.filter((p) => p.stock === 0).length;

  function resetImageSelections() {
    setMainImageFile(null);
    setSecondaryImageFile(null);
    setRemoveMainImage(false);
    setRemoveSecondaryImage(false);
  }

  function openAddModal() {
    setEditingId(null);
    setForm(emptyForm);
    resetImageSelections();
    setShowModal(true);
  }

  function openEditModal(product: Product) {
    setEditingId(product.id);
    resetImageSelections();

    setForm({
      name: product.name,
      category_id: product.category_id,
      brand: product.brand || "",
      description: product.description || "",
      image_url: product.image_url || "",
      secondary_img_url: product.secondary_img_url || "",
      price: String(product.price),
      discount_percentage: String(Number(product.discount_percentage ?? 0)),
      stock: String(product.stock),
      unit: product.unit,
    });

    setShowModal(true);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (saving) return;

    if (!form.category_id) {
      await showWarningAlert("Validation Error", "Please select a category.");
      return;
    }

    if (
      !form.name.trim() ||
      !form.price ||
      form.stock === "" ||
      !form.unit.trim()
    ) {
      await showWarningAlert(
        "Validation Error",
        "Please fill in all required fields.",
      );
      return;
    }

    const price = Number(form.price);
    const stock = Number(form.stock);
    const discountRaw = form.discount_percentage.trim();
    const discountPercentage = discountRaw === "" ? 0 : Number(discountRaw);

    if (!Number.isFinite(price) || price < 0) {
      await showWarningAlert("Validation Error", "Enter a valid price.");
      return;
    }

    if (
      !Number.isFinite(discountPercentage) ||
      discountPercentage < 0 ||
      discountPercentage > 100
    ) {
      await showWarningAlert(
        "Validation Error",
        "Discount percentage must be between 0 and 100.",
      );
      return;
    }

    if (!Number.isInteger(stock) || stock < 0) {
      await showWarningAlert(
        "Validation Error",
        "Stock must be a non-negative whole number.",
      );
      return;
    }

    const isEditing = Boolean(editingId);
    const hasImageUpload = Boolean(mainImageFile || secondaryImageFile);

    const formData = new FormData();
    formData.append("name", form.name.trim());
    formData.append("category_id", form.category_id);
    formData.append("price", String(price));
    formData.append("discount_percentage", String(discountPercentage));
    formData.append("stock", String(stock));
    formData.append("unit", form.unit.trim());

    if (form.brand.trim() || isEditing) {
      formData.append("brand", form.brand.trim());
    }
    if (form.description.trim() || isEditing) {
      formData.append("description", form.description.trim());
    }

    if (mainImageFile) {
      formData.append("image", mainImageFile);
    } else if (isEditing && removeMainImage) {
      formData.append("remove_image", "true");
    }

    if (secondaryImageFile) {
      formData.append("secondary_image", secondaryImageFile);
    } else if (isEditing && removeSecondaryImage) {
      formData.append("remove_secondary_image", "true");
    }

    try {
      setSaving(true);
      showLoadingAlert(
        hasImageUpload
          ? "Uploading Image & Saving..."
          : isEditing
            ? "Updating Product..."
            : "Creating Product...",
        hasImageUpload
          ? "Please wait while your image uploads to ImgBB and the product is saved."
          : "Please wait while we save your changes.",
      );

      const response = await fetch(
        editingId
          ? `/api/admin/products/${editingId}`
          : "/api/admin/products",
        {
          method: editingId ? "PATCH" : "POST",
          body: formData,
        }
      );

      closeAlert();

      if (!response.ok) {
        const message = await getErrorMessage(response);
        if (isAuthStatus(response.status)) {
          await showAuthErrorAlert(message, response.status);
        } else {
          await showErrorAlert(
            isEditing ? "Update Failed" : "Creation Failed",
            message,
          );
        }
        return;
      }

      setShowModal(false);
      setForm(emptyForm);
      setEditingId(null);
      resetImageSelections();

      await loadData();

      await showSuccessAlert(
        isEditing ? "Product Updated" : "Product Created",
        isEditing
          ? "Product updated successfully."
          : "Product created successfully.",
      );
    } catch (err) {
      closeAlert();
      await showErrorAlert(
        "Request Failed",
        err instanceof Error ? err.message : "Failed to save product.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(product: Product) {
    if (deletingId) return;

    const confirmed = await confirmDelete("Product", product.name);
    if (!confirmed) return;

    try {
      setDeletingId(product.id);
      showLoadingAlert(
        "Deleting Product...",
        "Please wait while we remove this product.",
      );

      const response = await fetch(`/api/admin/products/${product.id}`, {
        method: "DELETE",
      });

      closeAlert();

      if (!response.ok) {
        const message = await getErrorMessage(response);
        if (isAuthStatus(response.status)) {
          await showAuthErrorAlert(message, response.status);
        } else {
          await showErrorAlert("Deletion Failed", message);
        }
        return;
      }

      await loadData();
      await showSuccessAlert(
        "Product Deleted",
        "Product deleted successfully.",
      );
    } catch (err) {
      closeAlert();
      await showErrorAlert(
        "Request Failed",
        err instanceof Error ? err.message : "Failed to delete product.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-5 md:p-8 lg:p-10">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1 text-sm font-medium text-teal-700">
            FreshMart BD / Admin
          </p>

          <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">
            Products
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage your grocery store products.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800"
        >
          <Plus size={18} />
          Add Product
        </button>
      </div>

      {/* Statistics */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <Package className="text-teal-700" size={22} />
          <p className="mt-3 text-sm text-slate-500">Total Products</p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">
            {products.length}
          </h2>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <Package className="text-emerald-600" size={22} />
          <p className="mt-3 text-sm text-slate-500">In Stock</p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">
            {inStockCount}
          </h2>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <Package className="text-orange-600" size={22} />
          <p className="mt-3 text-sm text-slate-500">Out of Stock</p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">
            {outOfStockCount}
          </h2>
        </div>
      </div>

      {/* Product Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5">
          <div>
            <h2 className="font-bold text-slate-900">All Products</h2>
            <p className="mt-1 text-xs text-slate-400">
              {filteredProducts.length} products found
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-teal-600 sm:w-56"
              />
            </div>

            <div className="relative">
              <Filter
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-xl border border-slate-200 py-2.5 pl-9 pr-4 text-sm outline-none focus:border-teal-600"
              >
                <option value="All">All Categories</option>

                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={loadData}
              disabled={loading}
              className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              title="Refresh products"
            >
              <RefreshCw
                size={18}
                className={loading ? "animate-spin" : ""}
              />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-4">Product</th>
                <th className="px-5 py-4">Category</th>
                <th className="px-5 py-4">Price</th>
                <th className="px-5 py-4">Stock</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-16 text-center text-slate-500">
                    Loading products...
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-16 text-center">
                    <Package size={38} className="mx-auto text-slate-300" />
                    <h3 className="mt-3 font-semibold text-slate-700">
                      No products found
                    </h3>
                    <p className="mt-1 text-sm text-slate-400">
                      Add a product or change your search.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt={product.name}
                            className="h-11 w-11 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                            <Package size={20} />
                          </div>
                        )}

                        <div>
                          <p className="font-semibold text-slate-800">
                            {product.name}
                          </p>
                          <p className="text-xs text-slate-400">
                            {product.brand || "No brand"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {product.category?.name ||
                        categories.find((c) => c.id === product.category_id)?.name ||
                        "Unknown"}
                    </td>

                    <td className="px-5 py-4 font-medium text-slate-800">
                      {(() => {
                        const discount = getProductDiscountInfo(
                          product.price,
                          product.discount_percentage,
                        );
                        if (!discount.hasDiscount) {
                          return (
                            <>
                              ৳{discount.originalPrice.toFixed(2)} / {product.unit}
                            </>
                          );
                        }
                        return (
                          <div className="space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-teal-700">
                                ৳{discount.discountedPrice.toFixed(2)}
                              </span>
                              <span className="text-xs text-slate-400 line-through">
                                ৳{discount.originalPrice.toFixed(2)}
                              </span>
                              <span className="text-xs font-normal text-slate-500">
                                / {product.unit}
                              </span>
                            </div>
                            <span className="inline-block rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-600">
                              {discount.badgeLabel}
                            </span>
                          </div>
                        );
                      })()}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {product.stock}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${product.stock > 0
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-red-600"
                          }`}
                      >
                        {product.stock > 0 ? "In Stock" : "Out of Stock"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(product)}
                          className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                          aria-label="Edit product"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          onClick={() => deleteProduct(product)}
                          disabled={deletingId === product.id}
                          className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                          aria-label="Delete product"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editingId ? "Edit Product" : "Add New Product"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Enter product information below.
                </p>
              </div>

              <button
                onClick={() => {
                  setShowModal(false);
                  resetImageSelections();
                }}
                disabled={saving}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Product Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm({ ...form, name: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
                    placeholder="Enter product name"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Category *
                  </label>
                  <select
                    required
                    value={form.category_id}
                    onChange={(e) =>
                      setForm({ ...form, category_id: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-600"
                  >
                    <option value="">Select category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Brand
                  </label>
                  <input
                    value={form.brand}
                    onChange={(e) =>
                      setForm({ ...form, brand: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
                    placeholder="Brand name"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Price (৳) *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Discount (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={form.discount_percentage}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        discount_percentage: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
                    placeholder="0"
                  />
                  {(() => {
                    const previewPrice = Number(form.price);
                    const previewPct = Number(form.discount_percentage);
                    if (
                      Number.isFinite(previewPrice) &&
                      previewPrice > 0 &&
                      Number.isFinite(previewPct) &&
                      previewPct > 0 &&
                      previewPct <= 100
                    ) {
                      const preview = getProductDiscountInfo(
                        previewPrice,
                        previewPct,
                      );
                      return (
                        <p className="mt-1.5 text-xs font-medium text-teal-700">
                          Final price: ৳{preview.discountedPrice.toFixed(2)}{" "}
                          <span className="text-slate-400">
                            ({preview.badgeLabel})
                          </span>
                        </p>
                      );
                    }
                    return (
                      <p className="mt-1.5 text-xs text-slate-400">
                        Set 0 to remove discount (0–100%).
                      </p>
                    );
                  })()}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Stock *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock}
                    onChange={(e) =>
                      setForm({ ...form, stock: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
                    placeholder="0"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Unit *
                  </label>
                  <input
                    required
                    value={form.unit}
                    onChange={(e) =>
                      setForm({ ...form, unit: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
                    placeholder="kg, piece, liter"
                  />
                </div>

                <div className="sm:col-span-2 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <ImageUploadField
                    label="Main Product Image"
                    helperText="Primary"
                    existingUrl={form.image_url}
                    file={mainImageFile}
                    removed={removeMainImage}
                    onFileChange={(file) => {
                      setMainImageFile(file);
                      if (file) setRemoveMainImage(false);
                    }}
                    onRemoveExisting={() => setRemoveMainImage(true)}
                    uploading={saving}
                    disabled={saving}
                  />

                  <ImageUploadField
                    label="Secondary Image"
                    helperText="Optional"
                    existingUrl={form.secondary_img_url}
                    file={secondaryImageFile}
                    removed={removeSecondaryImage}
                    onFileChange={(file) => {
                      setSecondaryImageFile(file);
                      if (file) setRemoveSecondaryImage(false);
                    }}
                    onRemoveExisting={() => setRemoveSecondaryImage(true)}
                    uploading={saving}
                    disabled={saving}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                    className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600"
                    placeholder="Product description..."
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetImageSelections();
                  }}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? mainImageFile || secondaryImageFile
                      ? "Uploading & Saving..."
                      : "Saving..."
                    : editingId
                      ? "Update Product"
                      : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
