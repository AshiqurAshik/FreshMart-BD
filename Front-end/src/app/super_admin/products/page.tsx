'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';

import {
  Package,
  PackageCheck,
  AlertTriangle,
  PackageX,
  Search,
  Eye,
  PencilLine,
  ArrowUpDown,
  TrendingUp,
  TrendingDown,
  Trash2,
  X,
  RefreshCw,
  RotateCcw,
  CircleCheck,
  CircleAlert,
  Image as ImageIcon,
  LoaderCircle,
} from 'lucide-react';

import ImageUploadField from '@/components/admin/ImageUploadField';
import Pagination from '@/components/super_admin/Pagination';
import { formatCurrency } from '@/lib/super-admin-analytics-data';
import { getProductDiscountInfo } from '@/lib/discount';
import type {
  StoreCategory,
  StoreProduct,
} from '@/lib/super-admin-store-types';

type StockFilter = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock';
type SortOption =
  | 'name_asc'
  | 'name_desc'
  | 'price_asc'
  | 'price_desc'
  | 'stock_asc'
  | 'stock_desc';
type StockAction = 'increase' | 'decrease';

type ProductEditFormState = {
  name: string;
  category_id: string;
  brand: string;
  description: string;
  price: string;
  discount_percentage: string;
  stock: string;
  unit: string;
};

const LOW_STOCK_THRESHOLD = 10;

const emptyEditForm: ProductEditFormState = {
  name: '',
  category_id: '',
  brand: '',
  description: '',
  price: '',
  discount_percentage: '0',
  stock: '',
  unit: '',
};

function extractMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object' || !('message' in payload)) {
    return fallback;
  }
  const msg = (payload as { message?: unknown }).message;
  if (Array.isArray(msg)) {
    return (
      msg.filter((x): x is string => typeof x === 'string').join(' ') || fallback
    );
  }
  return typeof msg === 'string' && msg.trim() !== '' ? msg : fallback;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function getStockMeta(stock: number): {
  label: string;
  badgeClass: string;
} {
  if (stock === 0) {
    return {
      label: 'Out of Stock',
      badgeClass: 'bg-error-soft text-error',
    };
  }
  if (stock <= LOW_STOCK_THRESHOLD) {
    return {
      label: 'Low Stock',
      badgeClass: 'bg-warning-soft text-warning',
    };
  }
  return {
    label: 'In Stock',
    badgeClass: 'bg-success-soft text-success',
  };
}

function formatDateTime(value?: string): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-BD', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function SuperAdminProductsPage() {
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');

  // Search, filter, sort, pagination
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('name_asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // View modal
  const [viewTarget, setViewTarget] = useState<StoreProduct | null>(null);

  // Edit modal (reuses Admin ImageUploadField & /api/admin/products/[id])
  const [editingProduct, setEditingProduct] = useState<StoreProduct | null>(null);
  const [formData, setFormData] = useState<ProductEditFormState>(emptyEditForm);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [removeExistingImage, setRemoveExistingImage] = useState(false);
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Update Stock modal
  const [stockTarget, setStockTarget] = useState<StoreProduct | null>(null);
  const [stockAction, setStockAction] = useState<StockAction>('increase');
  const [stockQuantity, setStockQuantity] = useState('1');
  const [stockError, setStockError] = useState('');
  const [savingStock, setSavingStock] = useState(false);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<StoreProduct | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Page-level alerts
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const viewDialogRef = useRef<HTMLDialogElement>(null);
  const editDialogRef = useRef<HTMLDialogElement>(null);
  const stockDialogRef = useRef<HTMLDialogElement>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = viewDialogRef.current;
    if (viewTarget) dialog?.showModal();
    else dialog?.close();
  }, [viewTarget]);

  useEffect(() => {
    const dialog = editDialogRef.current;
    if (editingProduct) dialog?.showModal();
    else dialog?.close();
  }, [editingProduct]);

  useEffect(() => {
    const dialog = stockDialogRef.current;
    if (stockTarget) dialog?.showModal();
    else dialog?.close();
  }, [stockTarget]);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (deleteTarget) dialog?.showModal();
    else dialog?.close();
  }, [deleteTarget]);

  const fetchAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);

    try {
      const [productsRes, categoriesRes] = await Promise.all([
        fetch('/api/products', { cache: 'no-store' }),
        fetch('/api/categories', { cache: 'no-store' }),
      ]);

      const [productsPayload, categoriesPayload] = await Promise.all([
        readJson(productsRes),
        readJson(categoriesRes),
      ]);

      if (!productsRes.ok) {
        setLoadError(extractMessage(productsPayload, 'Unable to load products.'));
        return;
      }

      if (!categoriesRes.ok) {
        setLoadError(extractMessage(categoriesPayload, 'Unable to load categories.'));
        return;
      }

      const rawProducts = Array.isArray(productsPayload) ? productsPayload : [];
      const rawCategories = Array.isArray(categoriesPayload) ? categoriesPayload : [];

      setProducts(
        rawProducts.map((p: StoreProduct) => ({
          ...p,
          price: Number(p.price) || 0,
          discount_percentage: Number(p.discount_percentage ?? 0) || 0,
          stock: Number(p.stock) || 0,
        })),
      );
      setCategories(rawCategories);
      setLoadError('');
    } catch {
      setLoadError('Unable to connect to the server. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!active) return;
      await fetchAll(false);
    }
    init();
    return () => {
      active = false;
    };
  }, [fetchAll]);

  const categoryNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const cat of categories) {
      map.set(cat.id, cat.name);
    }
    return map;
  }, [categories]);

  // Dynamic statistics from real PostgreSQL products
  const stats = useMemo(() => {
    let inStock = 0;
    let lowStock = 0;
    let outOfStock = 0;

    for (const p of products) {
      if (p.stock === 0) outOfStock += 1;
      else if (p.stock <= LOW_STOCK_THRESHOLD) lowStock += 1;
      else inStock += 1;
    }

    return {
      total: products.length,
      inStock,
      lowStock,
      outOfStock,
    };
  }, [products]);

  const filteredAndSorted = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    const filtered = products.filter((product) => {
      const catName =
        product.category?.name || categoryNameById.get(product.category_id) || '';

      const matchesSearch =
        keyword === '' ||
        product.name.toLowerCase().includes(keyword) ||
        (product.brand ?? '').toLowerCase().includes(keyword) ||
        catName.toLowerCase().includes(keyword);

      const matchesCategory =
        categoryFilter === 'all' || product.category_id === categoryFilter;

      const matchesStock =
        stockFilter === 'all' ||
        (stockFilter === 'out_of_stock' && product.stock === 0) ||
        (stockFilter === 'low_stock' &&
          product.stock > 0 &&
          product.stock <= LOW_STOCK_THRESHOLD) ||
        (stockFilter === 'in_stock' && product.stock > LOW_STOCK_THRESHOLD);

      return matchesSearch && matchesCategory && matchesStock;
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'name_desc':
          return b.name.localeCompare(a.name);
        case 'price_asc':
          return a.price - b.price;
        case 'price_desc':
          return b.price - a.price;
        case 'stock_asc':
          return a.stock - b.stock;
        case 'stock_desc':
          return b.stock - a.stock;
        case 'name_asc':
        default:
          return a.name.localeCompare(b.name);
      }
    });
  }, [products, search, categoryFilter, stockFilter, sortBy, categoryNameById]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / itemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const currentProducts = filteredAndSorted.slice(
    (safeCurrentPage - 1) * itemsPerPage,
    safeCurrentPage * itemsPerPage,
  );

  const hasFilters =
    search.trim() !== '' || categoryFilter !== 'all' || stockFilter !== 'all';

  // Open Edit modal
  const openEditModal = (product: StoreProduct) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      category_id: product.category_id,
      brand: product.brand ?? '',
      description: product.description ?? '',
      price: String(product.price),
      discount_percentage: String(Number(product.discount_percentage ?? 0)),
      stock: String(product.stock),
      unit: product.unit,
    });
    setImageFile(null);
    setRemoveExistingImage(false);
    setEditError('');
    setSuccessMessage('');
    setErrorMessage('');
  };

  // Save Edit modal (reuses Admin endpoint & multipart/form-data handling)
  const handleSaveEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingProduct || savingEdit) return;

    const name = formData.name.trim();
    const unit = formData.unit.trim();
    const price = Number(formData.price);
    const discountRaw = formData.discount_percentage.trim();
    const discountPercentage = discountRaw === '' ? 0 : Number(discountRaw);
    const stock = Number(formData.stock);

    if (!name || !formData.category_id || !unit) {
      setEditError('Name, category, and unit are required.');
      return;
    }

    if (!Number.isFinite(price) || price < 0) {
      setEditError('Price must be a valid non-negative number.');
      return;
    }

    if (
      !Number.isFinite(discountPercentage) ||
      discountPercentage < 0 ||
      discountPercentage > 100
    ) {
      setEditError('Discount percentage must be between 0 and 100.');
      return;
    }

    if (!Number.isInteger(stock) || stock < 0) {
      setEditError('Stock must be a valid non-negative integer.');
      return;
    }

    const hasImageChange = imageFile !== null || removeExistingImage;

    try {
      setSavingEdit(true);
      setEditError('');

      const url = `/api/admin/products/${encodeURIComponent(editingProduct.id)}`;
      let response: Response;

      if (hasImageChange) {
        const body = new FormData();
        body.append('name', name);
        body.append('category_id', formData.category_id);
        body.append('price', String(price));
        body.append('discount_percentage', String(discountPercentage));
        body.append('stock', String(stock));
        body.append('unit', unit);

        if (formData.brand.trim() !== '') {
          body.append('brand', formData.brand.trim());
        }
        if (formData.description.trim() !== '') {
          body.append('description', formData.description.trim());
        }
        if (imageFile) {
          body.append('image', imageFile, imageFile.name);
        } else if (removeExistingImage) {
          body.append('remove_image', 'true');
        }

        response = await fetch(url, {
          method: 'PATCH',
          credentials: 'include',
          body,
        });
      } else {
        const payload: Record<string, unknown> = {
          name,
          category_id: formData.category_id,
          price,
          discount_percentage: discountPercentage,
          stock,
          unit,
        };

        if (formData.brand.trim() !== '') {
          payload.brand = formData.brand.trim();
        }
        if (formData.description.trim() !== '') {
          payload.description = formData.description.trim();
        }

        response = await fetch(url, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payload),
        });
      }

      const body = await readJson(response);

      if (!response.ok) {
        setEditError(extractMessage(body, 'Unable to update product.'));
        return;
      }

      setEditingProduct(null);
      setImageFile(null);
      setRemoveExistingImage(false);
      setSuccessMessage(`Product "${name}" updated successfully.`);
      await fetchAll(true);
    } catch {
      setEditError('Network error. Please try again.');
    } finally {
      setSavingEdit(false);
    }
  };

  // Stock modal derived values
  const openStockModal = (product: StoreProduct) => {
    setStockTarget(product);
    setStockAction('increase');
    setStockQuantity('1');
    setStockError('');
    setSuccessMessage('');
    setErrorMessage('');
  };

  const parsedStockQty = Number(stockQuantity);
  const isValidStockQty =
    stockQuantity.trim() !== '' &&
    Number.isInteger(parsedStockQty) &&
    parsedStockQty > 0;

  const resultingStock = useMemo(() => {
    if (!stockTarget || !isValidStockQty) return null;
    return stockAction === 'increase'
      ? stockTarget.stock + parsedStockQty
      : stockTarget.stock - parsedStockQty;
  }, [stockTarget, stockAction, parsedStockQty, isValidStockQty]);

  // Apply stock update safely by fetching latest DB stock first to avoid stale overwrites
  const handleConfirmStockUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!stockTarget || savingStock) return;

    if (!isValidStockQty) {
      setStockError('Please enter a valid positive whole number.');
      return;
    }

    try {
      setSavingStock(true);
      setStockError('');

      // Re-fetch latest stock before computing final value
      const latestRes = await fetch(
        `/api/products/${encodeURIComponent(stockTarget.id)}`,
        { cache: 'no-store' },
      );
      const latestPayload = (await readJson(latestRes)) as StoreProduct | null;

      if (!latestRes.ok || !latestPayload) {
        setStockError(
          extractMessage(
            latestPayload,
            'Unable to verify current stock. Please refresh and try again.',
          ),
        );
        return;
      }

      const latestStock = Number(latestPayload.stock);
      if (!Number.isInteger(latestStock) || latestStock < 0) {
        setStockError('Received invalid stock value from server.');
        return;
      }

      const finalStock =
        stockAction === 'increase'
          ? latestStock + parsedStockQty
          : latestStock - parsedStockQty;

      if (finalStock < 0) {
        setStockTarget({ ...stockTarget, stock: latestStock });
        setStockError(
          `Cannot decrease by ${parsedStockQty}. Latest available stock is ${latestStock} ${stockTarget.unit}.`,
        );
        return;
      }

      const patchRes = await fetch(
        `/api/admin/products/${encodeURIComponent(stockTarget.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ stock: finalStock }),
        },
      );

      const patchPayload = await readJson(patchRes);

      if (!patchRes.ok) {
        setStockError(extractMessage(patchPayload, 'Unable to update stock.'));
        return;
      }

      const updatedName = stockTarget.name;
      const updatedUnit = stockTarget.unit;
      setStockTarget(null);
      setSuccessMessage(
        `Stock for "${updatedName}" updated from ${latestStock} to ${finalStock} ${updatedUnit}.`,
      );
      await fetchAll(true);
    } catch {
      setStockError('Network error while updating stock. Please try again.');
    } finally {
      setSavingStock(false);
    }
  };

  // Delete product
  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;

    try {
      setDeleting(true);
      setDeleteError('');

      const response = await fetch(
        `/api/admin/products/${encodeURIComponent(deleteTarget.id)}`,
        {
          method: 'DELETE',
          credentials: 'include',
        },
      );

      const body = await readJson(response);

      if (!response.ok) {
        setDeleteError(extractMessage(body, 'Unable to delete product.'));
        return;
      }

      const deletedName = deleteTarget.name;
      setDeleteTarget(null);
      setSuccessMessage(`Product "${deletedName}" deleted successfully.`);
      await fetchAll(true);
    } catch {
      setDeleteError('Network error. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const inputStyle =
    'w-full rounded-xl border border-border-subtle bg-page-bg px-4 py-3 text-sm text-text-heading outline-none transition placeholder:text-text-secondary/60 focus:border-brand-teal focus:bg-white focus:ring-2 focus:ring-soft-aqua';

  return (
    <div className="space-y-6">
      {/* Page Heading — No Add Product button for Super Admin */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-teal">
            Store Management
          </p>
          <h2 className="mt-2 text-2xl font-black tracking-tight text-text-heading sm:text-3xl">
            Product Management
          </h2>
          <p className="mt-2 text-sm text-text-secondary">
            View, edit, manage stock, and remove existing products created through
            the Admin Panel.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchAll(true)}
          disabled={loading || refreshing}
          className="inline-flex w-fit items-center gap-2 rounded-xl border border-border-subtle bg-card-surface px-5 py-3 text-sm font-bold text-text-heading shadow-sm transition hover:border-brand-teal/40 hover:bg-soft-aqua hover:text-brand-teal disabled:opacity-60"
        >
          <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </section>

      {/* Dynamic Product Statistics */}
      {!loading && !loadError && (
        <section className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
          <div className="rounded-3xl border border-border-subtle bg-card-surface p-5 shadow-sm">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-soft-aqua text-brand-teal">
              <Package size={22} />
            </div>
            <p className="text-xs font-bold uppercase tracking-wide text-text-secondary">
              Total Products
            </p>
            <p className="mt-1.5 text-2xl font-black text-text-heading">
              {stats.total}
            </p>
          </div>

          <div className="rounded-3xl border border-border-subtle bg-card-surface p-5 shadow-sm">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-success-soft text-success">
              <PackageCheck size={22} />
            </div>
            <p className="text-xs font-bold uppercase tracking-wide text-text-secondary">
              In Stock
            </p>
            <p className="mt-1.5 text-2xl font-black text-text-heading">
              {stats.inStock}
            </p>
          </div>

          <div className="rounded-3xl border border-border-subtle bg-card-surface p-5 shadow-sm">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-warning-soft text-warning">
              <AlertTriangle size={22} />
            </div>
            <p className="text-xs font-bold uppercase tracking-wide text-text-secondary">
              Low Stock (≤ {LOW_STOCK_THRESHOLD})
            </p>
            <p className="mt-1.5 text-2xl font-black text-text-heading">
              {stats.lowStock}
            </p>
          </div>

          <div className="rounded-3xl border border-border-subtle bg-card-surface p-5 shadow-sm">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-error-soft text-error">
              <PackageX size={22} />
            </div>
            <p className="text-xs font-bold uppercase tracking-wide text-text-secondary">
              Out of Stock
            </p>
            <p className="mt-1.5 text-2xl font-black text-text-heading">
              {stats.outOfStock}
            </p>
          </div>
        </section>
      )}

      {successMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-success/20 bg-success-soft px-5 py-4 text-success"
        >
          <div className="flex items-center gap-3 text-sm font-semibold">
            <CircleCheck size={20} className="shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            aria-label="Dismiss success"
            className="rounded-lg p-1 hover:bg-white"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-error-border bg-error-soft px-5 py-4 text-error"
        >
          <div className="flex items-center gap-3 text-sm font-semibold">
            <CircleAlert size={20} className="shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage('')}
            aria-label="Dismiss error"
            className="rounded-lg p-1 hover:bg-white"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Main Table Card */}
      <section className="overflow-hidden rounded-3xl border border-border-subtle bg-card-surface shadow-sm">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <LoaderCircle size={30} className="animate-spin text-brand-teal" />
            <p className="mt-3 text-sm font-semibold text-text-secondary">
              Loading products...
            </p>
          </div>
        ) : loadError ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <CircleAlert size={36} className="text-error" />
            <p className="mt-3 text-sm font-semibold text-text-heading">
              {loadError}
            </p>
            <button
              type="button"
              onClick={() => fetchAll(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-teal px-5 py-2.5 text-sm font-bold text-white"
            >
              <RefreshCw size={15} />
              Retry
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h3 className="text-xl font-black text-text-heading">
                    All Products
                  </h3>
                  <span className="rounded-full bg-soft-aqua px-3 py-1 text-xs font-bold text-brand-teal">
                    {filteredAndSorted.length}
                  </span>
                </div>

                {hasFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setCategoryFilter('all');
                      setStockFilter('all');
                      setCurrentPage(1);
                    }}
                    className="flex items-center gap-1.5 text-sm font-bold text-brand-teal"
                  >
                    <RotateCcw size={15} />
                    Clear Filters
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[1fr_190px_180px_180px]">
                <div className="relative">
                  <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Search by product name or brand..."
                    className="w-full rounded-xl border border-border-subtle bg-page-bg py-3 pl-11 pr-4 text-sm text-text-heading outline-none transition focus:border-brand-teal focus:bg-white focus:ring-2 focus:ring-soft-aqua"
                  />
                </div>

                <select
                  value={categoryFilter}
                  aria-label="Filter by category"
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className={inputStyle}
                >
                  <option value="all">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>

                <select
                  value={stockFilter}
                  aria-label="Filter by stock status"
                  onChange={(e) => {
                    setStockFilter(e.target.value as StockFilter);
                    setCurrentPage(1);
                  }}
                  className={inputStyle}
                >
                  <option value="all">All Stock Statuses</option>
                  <option value="in_stock">In Stock</option>
                  <option value="low_stock">Low Stock</option>
                  <option value="out_of_stock">Out of Stock</option>
                </select>

                <select
                  value={sortBy}
                  aria-label="Sort products"
                  onChange={(e) => {
                    setSortBy(e.target.value as SortOption);
                    setCurrentPage(1);
                  }}
                  className={inputStyle}
                >
                  <option value="name_asc">Sort: Name (A–Z)</option>
                  <option value="name_desc">Sort: Name (Z–A)</option>
                  <option value="price_asc">Sort: Price (Low–High)</option>
                  <option value="price_desc">Sort: Price (High–Low)</option>
                  <option value="stock_asc">Sort: Stock (Low–High)</option>
                  <option value="stock_desc">Sort: Stock (High–Low)</option>
                </select>
              </div>
            </div>

            {currentProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <Package size={36} className="text-brand-teal" />
                <p className="mt-3 text-base font-bold text-text-heading">
                  No products found
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] text-left">
                  <thead className="bg-page-bg">
                    <tr>
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-wide text-text-secondary">
                        Product
                      </th>
                      <th className="px-4 py-4 text-xs font-bold uppercase tracking-wide text-text-secondary">
                        Category
                      </th>
                      <th className="px-4 py-4 text-xs font-bold uppercase tracking-wide text-text-secondary">
                        Brand
                      </th>
                      <th className="px-4 py-4 text-right text-xs font-bold uppercase tracking-wide text-text-secondary">
                        Price (৳)
                      </th>
                      <th className="px-4 py-4 text-right text-xs font-bold uppercase tracking-wide text-text-secondary">
                        Stock
                      </th>
                      <th className="px-4 py-4 text-center text-xs font-bold uppercase tracking-wide text-text-secondary">
                        Unit
                      </th>
                      <th className="px-4 py-4 text-center text-xs font-bold uppercase tracking-wide text-text-secondary">
                        Status
                      </th>
                      <th className="px-6 py-4 text-right text-xs font-bold uppercase tracking-wide text-text-secondary">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentProducts.map((product) => {
                      const stockMeta = getStockMeta(product.stock);
                      const categoryName =
                        product.category?.name ||
                        categoryNameById.get(product.category_id) ||
                        'Uncategorized';

                      return (
                        <tr
                          key={product.id}
                          className="border-b border-border-subtle last:border-0 hover:bg-page-bg"
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              {product.image_url ? (
                                <img
                                  src={product.image_url}
                                  alt={product.name}
                                  className="h-11 w-11 shrink-0 rounded-xl border border-border-subtle bg-page-bg object-cover"
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                  }}
                                />
                              ) : (
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-page-bg text-text-secondary/60">
                                  <ImageIcon size={18} />
                                </div>
                              )}
                              <p className="max-w-[220px] truncate text-sm font-bold text-text-heading">
                                {product.name}
                              </p>
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <span className="rounded-full bg-soft-aqua px-3 py-1 text-xs font-bold text-brand-teal">
                              {categoryName}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-sm text-text-secondary">
                            {product.brand || '—'}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-bold text-text-heading">
                            {(() => {
                              const discount = getProductDiscountInfo(
                                product.price,
                                product.discount_percentage,
                              );
                              if (!discount.hasDiscount) {
                                return formatCurrency(product.price);
                              }
                              return (
                                <div className="flex flex-col items-end gap-0.5">
                                  <span className="text-brand-teal">
                                    {formatCurrency(discount.discountedPrice)}
                                  </span>
                                  <span className="flex items-center gap-1 text-[11px] font-medium">
                                    <span className="text-text-secondary line-through">
                                      {formatCurrency(discount.originalPrice)}
                                    </span>
                                    <span className="rounded-full bg-error-soft px-1.5 py-0.5 font-bold text-error">
                                      {discount.badgeLabel}
                                    </span>
                                  </span>
                                </div>
                              );
                            })()}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-bold text-text-heading">
                            {product.stock}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-center text-xs font-semibold text-text-secondary">
                            {product.unit}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-center">
                            <span
                              className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${stockMeta.badgeClass}`}
                            >
                              {stockMeta.label}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-6 py-4">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setViewTarget(product)}
                                title="View Product"
                                aria-label={`View ${product.name}`}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-page-bg text-text-secondary transition hover:border-brand-teal/40 hover:bg-soft-aqua hover:text-brand-teal"
                              >
                                <Eye size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(product)}
                                title="Edit Product"
                                aria-label={`Edit ${product.name}`}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-soft-aqua text-brand-teal transition hover:bg-brand-teal hover:text-white"
                              >
                                <PencilLine size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() => openStockModal(product)}
                                title="Update Stock"
                                aria-label={`Update stock for ${product.name}`}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-warning-soft text-warning transition hover:bg-warning hover:text-white"
                              >
                                <ArrowUpDown size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDeleteError('');
                                  setDeleteTarget(product);
                                }}
                                title="Delete Product"
                                aria-label={`Delete ${product.name}`}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-error-soft text-error transition hover:bg-error hover:text-white"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {filteredAndSorted.length > 0 && (
              <Pagination
                currentPage={safeCurrentPage}
                totalPages={totalPages}
                totalItems={filteredAndSorted.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                onItemsPerPageChange={(value) => {
                  setItemsPerPage(value);
                  setCurrentPage(1);
                }}
              />
            )}
          </>
        )}
      </section>

      {/* View Product Details Modal (Read-Only) */}
      <dialog
        ref={viewDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          setViewTarget(null);
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-3xl border border-border-subtle bg-card-surface p-0 shadow-2xl backdrop:bg-black/40 open:flex open:flex-col"
      >
        {viewTarget && (
          <>
            <div className="flex shrink-0 items-center justify-between border-b border-border-subtle px-6 py-4">
              <h3 className="text-xl font-black text-text-heading">
                Product Details
              </h3>
              <button
                type="button"
                onClick={() => setViewTarget(null)}
                aria-label="Close details"
                className="rounded-xl p-2 text-text-secondary transition hover:bg-page-bg hover:text-error"
              >
                <X size={20} />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overflow-x-hidden p-6">
              <div className="flex items-start gap-4">
                {viewTarget.image_url ? (
                  <img
                    src={viewTarget.image_url}
                    alt={viewTarget.name}
                    className="h-24 w-24 shrink-0 rounded-2xl border border-border-subtle bg-page-bg object-cover"
                  />
                ) : (
                  <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border border-border-subtle bg-page-bg text-text-secondary/60">
                    <ImageIcon size={28} />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <h4 className="text-lg font-black text-text-heading">
                    {viewTarget.name}
                  </h4>
                  <p className="mt-1 text-sm text-text-secondary">
                    {viewTarget.brand || 'Unbranded'}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <span className="rounded-full bg-soft-aqua px-3 py-1 text-xs font-bold text-brand-teal">
                      {viewTarget.category?.name ||
                        categoryNameById.get(viewTarget.category_id) ||
                        'Uncategorized'}
                    </span>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        getStockMeta(viewTarget.stock).badgeClass
                      }`}
                    >
                      {getStockMeta(viewTarget.stock).label}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 rounded-2xl border border-border-subtle bg-page-bg p-4 text-center">
                <div>
                  <p className="text-[11px] font-bold uppercase text-text-secondary">
                    Price
                  </p>
                  <p className="mt-1 text-base font-black text-text-heading">
                    {(() => {
                      const discount = getProductDiscountInfo(
                        viewTarget.price,
                        viewTarget.discount_percentage,
                      );
                      if (!discount.hasDiscount) {
                        return formatCurrency(viewTarget.price);
                      }
                      return (
                        <span className="flex flex-col items-center">
                          <span className="text-brand-teal">
                            {formatCurrency(discount.discountedPrice)}
                          </span>
                          <span className="text-[11px] font-semibold text-text-secondary line-through">
                            {formatCurrency(discount.originalPrice)}
                          </span>
                        </span>
                      );
                    })()}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase text-text-secondary">
                    Stock
                  </p>
                  <p className="mt-1 text-base font-black text-text-heading">
                    {viewTarget.stock}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase text-text-secondary">
                    Unit
                  </p>
                  <p className="mt-1 text-base font-black text-text-heading">
                    {viewTarget.unit}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-text-secondary">
                  Description
                </p>
                <p className="mt-1.5 text-sm leading-6 text-text-heading">
                  {viewTarget.description?.trim() || 'No description provided.'}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 border-t border-border-subtle pt-4 text-xs text-text-secondary sm:grid-cols-2">
                <p>
                  Created:{' '}
                  <span className="font-semibold text-text-heading">
                    {formatDateTime(viewTarget.created_at)}
                  </span>
                </p>
                <p>
                  Updated:{' '}
                  <span className="font-semibold text-text-heading">
                    {formatDateTime(viewTarget.updated_at)}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex shrink-0 justify-end gap-3 border-t border-border-subtle px-6 py-4">
              <button
                type="button"
                onClick={() => setViewTarget(null)}
                className="rounded-xl border border-border-subtle px-5 py-2.5 text-sm font-bold text-text-secondary transition hover:bg-page-bg"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const p = viewTarget;
                  setViewTarget(null);
                  openEditModal(p);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-teal px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-teal-hover"
              >
                <PencilLine size={15} />
                Edit Product
              </button>
            </div>
          </>
        )}
      </dialog>

      {/* Edit Product Modal (Reuses Admin ImageUploadField) */}
      <dialog
        ref={editDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          if (!savingEdit) setEditingProduct(null);
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-hidden rounded-3xl border border-border-subtle bg-card-surface p-0 shadow-2xl backdrop:bg-black/40 open:flex open:flex-col"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border-subtle bg-card-surface px-6 py-4">
          <h3 className="text-xl font-black text-text-heading">Edit Product</h3>
          <button
            type="button"
            disabled={savingEdit}
            onClick={() => setEditingProduct(null)}
            aria-label="Close edit modal"
            className="rounded-xl p-2 text-text-secondary transition hover:bg-page-bg hover:text-error"
          >
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={handleSaveEdit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden px-6 py-5">
            {editError && (
              <div
                role="alert"
                className="rounded-xl border border-error-border bg-error-soft p-3 text-sm font-semibold text-error"
              >
                {editError}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-sm font-bold text-text-heading">
                Product Name *
              </label>
              <input
                type="text"
                required
                maxLength={200}
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className={inputStyle}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-bold text-text-heading">
                  Category *
                </label>
                <select
                  required
                  value={formData.category_id}
                  onChange={(e) =>
                    setFormData({ ...formData, category_id: e.target.value })
                  }
                  className={inputStyle}
                >
                  <option value="">Select category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-bold text-text-heading">
                  Brand
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={formData.brand}
                  onChange={(e) =>
                    setFormData({ ...formData, brand: e.target.value })
                  }
                  className={inputStyle}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1.5 block text-sm font-bold text-text-heading">
                  Price (৳) *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) =>
                    setFormData({ ...formData, price: e.target.value })
                  }
                  className={inputStyle}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-bold text-text-heading">
                  Discount (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={formData.discount_percentage}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      discount_percentage: e.target.value,
                    })
                  }
                  className={inputStyle}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-bold text-text-heading">
                  Stock *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="1"
                  value={formData.stock}
                  onChange={(e) =>
                    setFormData({ ...formData, stock: e.target.value })
                  }
                  className={inputStyle}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-bold text-text-heading">
                  Unit *
                </label>
                <input
                  type="text"
                  required
                  maxLength={30}
                  value={formData.unit}
                  onChange={(e) =>
                    setFormData({ ...formData, unit: e.target.value })
                  }
                  className={inputStyle}
                />
              </div>
            </div>

            <div>
              <ImageUploadField
                label="Product Image"
                helperText="Replace or remove the existing product image"
                existingUrl={editingProduct?.image_url ?? null}
                file={imageFile}
                removed={removeExistingImage}
                onFileChange={(nextFile) => {
                  setImageFile(nextFile);
                  if (nextFile) setRemoveExistingImage(false);
                }}
                onRemoveExisting={() => {
                  setImageFile(null);
                  setRemoveExistingImage(true);
                }}
                uploading={savingEdit}
                disabled={savingEdit}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-bold text-text-heading">
                Description
              </label>
              <textarea
                rows={3}
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                className={inputStyle}
              />
            </div>
          </div>

          <div className="flex shrink-0 justify-end gap-3 border-t border-border-subtle bg-card-surface px-6 py-4">
            <button
              type="button"
              disabled={savingEdit}
              onClick={() => setEditingProduct(null)}
              className="rounded-xl border border-border-subtle px-5 py-2.5 text-sm font-bold text-text-secondary transition hover:bg-page-bg disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-teal px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-teal-hover disabled:opacity-60"
            >
              {savingEdit && <LoaderCircle size={16} className="animate-spin" />}
              Save Changes
            </button>
          </div>
        </form>
      </dialog>

      {/* Update Stock Modal */}
      <dialog
        ref={stockDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          if (!savingStock) setStockTarget(null);
        }}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-border-subtle bg-card-surface p-0 shadow-2xl backdrop:bg-black/40"
      >
        {stockTarget && (
          <form onSubmit={handleConfirmStockUpdate}>
            <div className="flex items-center justify-between border-b border-border-subtle px-6 py-4">
              <h3 className="text-xl font-black text-text-heading">
                Update Stock
              </h3>
              <button
                type="button"
                disabled={savingStock}
                onClick={() => setStockTarget(null)}
                aria-label="Close stock modal"
                className="rounded-xl p-2 text-text-secondary hover:bg-page-bg hover:text-error"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div className="rounded-2xl border border-border-subtle bg-page-bg p-4">
                <p className="text-sm font-bold text-text-heading">
                  {stockTarget.name}
                </p>
                <p className="mt-1 text-xs text-text-secondary">
                  Current Stock:{' '}
                  <span className="font-black text-text-heading">
                    {stockTarget.stock} {stockTarget.unit}
                  </span>
                </p>
              </div>

              {stockError && (
                <div
                  role="alert"
                  className="rounded-xl border border-error-border bg-error-soft p-3 text-sm font-semibold text-error"
                >
                  {stockError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setStockAction('increase');
                    setStockError('');
                  }}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition ${
                    stockAction === 'increase'
                      ? 'border-brand-teal bg-soft-aqua text-brand-teal'
                      : 'border-border-subtle bg-page-bg text-text-secondary hover:border-brand-teal/40'
                  }`}
                >
                  <TrendingUp size={16} />
                  Increase
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStockAction('decrease');
                    setStockError('');
                  }}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition ${
                    stockAction === 'decrease'
                      ? 'border-error bg-error-soft text-error'
                      : 'border-border-subtle bg-page-bg text-text-secondary hover:border-error/40'
                  }`}
                >
                  <TrendingDown size={16} />
                  Decrease
                </button>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-bold text-text-heading">
                  Quantity *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="1"
                  disabled={savingStock}
                  value={stockQuantity}
                  onChange={(e) => {
                    setStockQuantity(e.target.value);
                    setStockError('');
                  }}
                  className={inputStyle}
                />
              </div>

              <div
                className={`rounded-2xl border p-4 text-sm ${
                  resultingStock !== null && resultingStock < 0
                    ? 'border-error-border bg-error-soft text-error'
                    : 'border-border-subtle bg-page-bg text-text-heading'
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span>Resulting Stock</span>
                  <span>
                    {resultingStock !== null
                      ? `${resultingStock} ${stockTarget.unit}`
                      : '—'}
                  </span>
                </div>
                {resultingStock !== null && resultingStock < 0 && (
                  <p className="mt-1 text-xs font-semibold">
                    Stock cannot become negative.
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-border-subtle px-6 py-4">
              <button
                type="button"
                disabled={savingStock}
                onClick={() => setStockTarget(null)}
                className="rounded-xl border border-border-subtle px-5 py-2.5 text-sm font-bold text-text-secondary hover:bg-page-bg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  savingStock ||
                  !isValidStockQty ||
                  (resultingStock !== null && resultingStock < 0)
                }
                className="inline-flex items-center gap-2 rounded-xl bg-brand-teal px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-teal-hover disabled:opacity-50"
              >
                {savingStock && (
                  <LoaderCircle size={16} className="animate-spin" />
                )}
                Confirm Update
              </button>
            </div>
          </form>
        )}
      </dialog>

      {/* Delete Product Confirmation Modal */}
      <dialog
        ref={deleteDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          if (!deleting) setDeleteTarget(null);
        }}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-border-subtle bg-card-surface p-6 shadow-2xl backdrop:bg-black/40"
      >
        <h3 className="text-xl font-black text-text-heading">Delete Product?</h3>
        <p className="mt-2 text-sm text-text-secondary">
          Are you sure you want to delete this product? Existing customer order
          history will be preserved by the backend.
        </p>

        {deleteTarget && (
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-border-subtle bg-page-bg p-3">
            {deleteTarget.image_url ? (
              <img
                src={deleteTarget.image_url}
                alt={deleteTarget.name}
                className="h-12 w-12 shrink-0 rounded-xl border border-border-subtle bg-white object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-white text-text-secondary/60">
                <ImageIcon size={18} />
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-text-heading">
                {deleteTarget.name}
              </p>
              <p className="text-xs text-text-secondary">
                {formatCurrency(deleteTarget.price)} · Stock: {deleteTarget.stock}{' '}
                {deleteTarget.unit}
              </p>
            </div>
          </div>
        )}

        {deleteError && (
          <div
            role="alert"
            className="mt-4 rounded-xl bg-error-soft p-3 text-sm font-semibold text-error"
          >
            {deleteError}
          </div>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={deleting}
            onClick={() => setDeleteTarget(null)}
            className="rounded-xl border border-border-subtle px-5 py-2.5 text-sm font-bold text-text-secondary hover:bg-page-bg"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={handleConfirmDelete}
            className="inline-flex items-center gap-2 rounded-xl bg-error px-5 py-2.5 text-sm font-bold text-white hover:bg-error-hover disabled:opacity-60"
          >
            {deleting && <LoaderCircle size={16} className="animate-spin" />}
            Delete
          </button>
        </div>
      </dialog>
    </div>
  );
}
