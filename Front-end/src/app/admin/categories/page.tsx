"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Tags, RefreshCw } from "lucide-react";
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

type Category = {
  id: string;
  name: string;
  image_url?: string | null;
};

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setName("");
    setExistingImageUrl(null);
    setImageFile(null);
    setRemoveImage(false);
  }

  async function loadCategories() {
    try {
      setLoading(true);

      const response = await fetch("/api/categories", {
        cache: "no-store",
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const message = extractApiErrorMessage(
          data,
          "Failed to load categories.",
        );
        if (isAuthStatus(response.status)) {
          await showAuthErrorAlert(message, response.status);
        } else {
          await showErrorAlert("Failed to Load Categories", message);
        }
        return;
      }

      setCategories(Array.isArray(data) ? data : data?.data ?? []);
    } catch (err) {
      await showErrorAlert(
        "Request Failed",
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCategories();
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (saving) return;

    if (!name.trim()) {
      await showWarningAlert("Validation Error", "Category name is required.");
      return;
    }

    const isEditing = Boolean(editingId);
    const hasImageUpload = Boolean(imageFile);

    const formData = new FormData();
    formData.append("name", name.trim());

    if (imageFile) {
      formData.append("image", imageFile);
    } else if (isEditing && removeImage) {
      formData.append("remove_image", "true");
    }

    try {
      setSaving(true);
      showLoadingAlert(
        hasImageUpload
          ? "Uploading Image & Saving..."
          : isEditing
            ? "Updating Category..."
            : "Creating Category...",
        hasImageUpload
          ? "Please wait while the category image uploads to ImgBB."
          : "Please wait while we save your changes.",
      );

      const response = await fetch(
        editingId
          ? `/api/admin/categories/${editingId}`
          : "/api/admin/categories",
        {
          method: editingId ? "PATCH" : "POST",
          body: formData,
        },
      );

      const data = await response.json().catch(() => null);
      closeAlert();

      if (!response.ok) {
        const message = extractApiErrorMessage(
          data,
          "Unable to save category.",
        );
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

      resetForm();
      await loadCategories();
      await showSuccessAlert(
        isEditing ? "Category Updated" : "Category Created",
        isEditing
          ? "Category updated successfully."
          : "Category created successfully.",
      );
    } catch (err) {
      closeAlert();
      await showErrorAlert(
        "Request Failed",
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(category: Category) {
    setEditingId(category.id);
    setName(category.name);
    setExistingImageUrl(category.image_url || null);
    setImageFile(null);
    setRemoveImage(false);
  }

  async function handleDelete(category: Category) {
    if (deletingId) return;

    const confirmed = await confirmDelete("Category", category.name);
    if (!confirmed) return;

    try {
      setDeletingId(category.id);
      showLoadingAlert(
        "Deleting Category...",
        "Please wait while we remove this category.",
      );

      const response = await fetch(`/api/admin/categories/${category.id}`, {
        method: "DELETE",
      });

      const data = await response.json().catch(() => null);
      closeAlert();

      if (!response.ok) {
        const message = extractApiErrorMessage(
          data,
          "Unable to delete category.",
        );
        if (isAuthStatus(response.status)) {
          await showAuthErrorAlert(message, response.status);
        } else {
          await showErrorAlert("Deletion Failed", message);
        }
        return;
      }

      if (editingId === category.id) {
        resetForm();
      }
      await loadCategories();
      await showSuccessAlert(
        "Category Deleted",
        "Category deleted successfully.",
      );
    } catch (err) {
      closeAlert();
      await showErrorAlert(
        "Request Failed",
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="min-h-screen p-5 sm:p-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Categories</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your product categories.
          </p>
        </div>

        <button
          onClick={loadCategories}
          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <form
          onSubmit={handleSubmit}
          className="h-fit space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <h2 className="flex items-center gap-2 font-semibold text-slate-900">
            <Plus size={19} className="text-teal-700" />
            {editingId ? "Edit Category" : "Add New Category"}
          </h2>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Category Name
            </label>

            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter category name"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            />
          </div>

          <ImageUploadField
            label="Category Image"
            helperText="Optional"
            existingUrl={existingImageUrl}
            file={imageFile}
            removed={removeImage}
            onFileChange={(file) => {
              setImageFile(file);
              if (file) setRemoveImage(false);
            }}
            onRemoveExisting={() => setRemoveImage(true)}
            uploading={saving}
            disabled={saving}
            compact
          />

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
            >
              <Plus size={16} />
              {saving
                ? imageFile
                  ? "Uploading..."
                  : "Saving..."
                : editingId
                  ? "Update"
                  : "Create"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm disabled:opacity-50"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5">
            <h2 className="font-semibold text-slate-900">
              All Categories ({categories.length})
            </h2>
          </div>

          {loading ? (
            <p className="p-8 text-center text-sm text-slate-500">
              Loading categories...
            </p>
          ) : categories.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              No categories found.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {categories.map((category) => (
                <div
                  key={category.id}
                  className="flex items-center justify-between gap-3 p-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {category.image_url ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={category.image_url}
                        alt={category.name}
                        className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover"
                      />
                    ) : (
                      <div className="rounded-lg bg-teal-50 p-2 text-teal-700">
                        <Tags size={19} />
                      </div>
                    )}
                    <span className="truncate text-sm font-medium text-slate-800">
                      {category.name}
                    </span>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      onClick={() => handleEdit(category)}
                      className="rounded-lg p-2 text-slate-500 hover:bg-teal-50 hover:text-teal-700"
                      title="Edit"
                    >
                      <Pencil size={17} />
                    </button>
                    <button
                      onClick={() => handleDelete(category)}
                      disabled={deletingId === category.id}
                      className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                      title="Delete"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
