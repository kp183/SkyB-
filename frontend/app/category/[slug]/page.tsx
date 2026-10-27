"use client";

import React, { use, useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  getCategoryBySlug,
  CategoryConfig,
  resolveCategoryIdsFromList,
  AGE_GROUPS,
} from "@/config/navigation";
import ProductCard from "@/components/ProductCard";
import Skeleton from "@/components/ui/Skeleton";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/Icon";
import { api } from "@/lib/api";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

let inMemoryCategoriesCache: Array<{ id: number; name: string }> | null = null;

function CategoryContent({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const category: CategoryConfig | undefined = getCategoryBySlug(slug);

  const [products, setProducts] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [categoryNotFound, setCategoryNotFound] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [gridColumns, setGridColumns] = useState<3 | 4>(4);

  // Read filter values from URL params
  const subcategory = searchParams.get("subcategory") || undefined;
  const maxPrice = searchParams.get("max_price") ? Number(searchParams.get("max_price")) : undefined;
  const minPrice = searchParams.get("min_price") ? Number(searchParams.get("min_price")) : undefined;
  const sort = searchParams.get("sort") || "popular";
  const inStock = searchParams.get("in_stock") === "true";
  const minRating = searchParams.get("min_rating") ? Number(searchParams.get("min_rating")) : undefined;
  const minDiscount = searchParams.get("min_discount") ? Number(searchParams.get("min_discount")) : undefined;
  const ageGroupParam = searchParams.get("age_group") || undefined;
  const q = searchParams.get("q") || undefined;
  const page = searchParams.get("page") ? Math.max(1, Number(searchParams.get("page"))) : 1;
  const pageSize = 24;

  const title = slug === "all" ? "All Products" : category?.name || `Category: ${slug}`;

  // Helper to update query params
  const updateQuery = (updates: Record<string, string | number | boolean | undefined | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, val]) => {
      if (val === undefined || val === null || val === "" || val === false) {
        params.delete(key);
      } else {
        params.set(key, String(val));
      }
    });
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const clearAllFilters = () => {
    router.push(pathname, { scroll: false });
  };

  useEffect(() => {
    async function loadProducts() {
      setLoading(true);
      setCategoryNotFound(false);
      try {
        const queryParams: any = {
          limit: pageSize,
          skip: (page - 1) * pageSize,
          sort,
        };

        if (slug !== "all") {
          if (!category) {
            setCategoryNotFound(true);
            setProducts([]);
            setTotalCount(0);
            return;
          }

          if (!inMemoryCategoriesCache) {
            try {
              inMemoryCategoriesCache = await api.getCategories();
            } catch (catErr) {
              console.error("Failed to fetch runtime categories:", catErr);
            }
          }

          const resolvedIds = resolveCategoryIdsFromList(
            slug,
            inMemoryCategoriesCache || []
          );

          if (resolvedIds.length === 0) {
            setCategoryNotFound(true);
            setProducts([]);
            setTotalCount(0);
            return;
          }

          queryParams.category_ids = resolvedIds.join(",");
          if (category.genderFilter) {
            queryParams.gender = category.genderFilter;
          }
        }

        if (subcategory) queryParams.subcategory = subcategory;
        if (maxPrice !== undefined) queryParams.max_price = maxPrice;
        if (minPrice !== undefined) queryParams.min_price = minPrice;
        if (inStock) queryParams.in_stock = true;
        if (minRating !== undefined) queryParams.min_rating = minRating;
        if (minDiscount !== undefined) queryParams.min_discount = minDiscount;
        if (q) queryParams.q = q;

        if (ageGroupParam) {
          const matchAge = AGE_GROUPS.find((ag) => ag.slug === ageGroupParam);
          if (matchAge) {
            queryParams.age_min_months = matchAge.minMonths;
            queryParams.age_max_months = matchAge.maxMonths;
          }
        }

        const res = await api.getProductsWithMeta(queryParams);
        if (res && res.data) {
          setProducts(res.data);
          setTotalCount(res.meta?.total ?? res.data.length);
        } else if (Array.isArray(res)) {
          setProducts(res);
          setTotalCount(res.length);
        } else {
          setProducts([]);
          setTotalCount(0);
        }
      } catch (err) {
        console.error("Failed to load category products", err);
        setProducts([]);
        setTotalCount(0);
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, [
    slug,
    category,
    subcategory,
    maxPrice,
    minPrice,
    sort,
    inStock,
    minRating,
    minDiscount,
    ageGroupParam,
    q,
    page,
  ]);

  const activeFiltersCount = [
    subcategory,
    maxPrice,
    minPrice,
    inStock,
    minRating,
    minDiscount,
    ageGroupParam,
    q,
  ].filter(Boolean).length;

  const totalPages = Math.ceil(totalCount / pageSize);

  return (
    <div className="w-full pt-28 bg-surface min-h-screen pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-6">
        {/* Breadcrumb Row */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-label-sm text-outline flex-wrap pt-2">
          <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1 font-bold">
            <Icon name="home" size={16} />
            <span>Home</span>
          </Link>
          <Icon name="chevron_right" size={14} />
          {slug !== "all" && category ? (
            <>
              <Link href={`/category/${slug}`} className="hover:text-primary transition-colors font-bold">
                {category.name}
              </Link>
              {subcategory && (
                <>
                  <Icon name="chevron_right" size={14} />
                  <span className="text-on-surface font-black">{subcategory}</span>
                </>
              )}
            </>
          ) : (
            <span className="text-on-surface font-black">All Products</span>
          )}
        </nav>

        {/* Page Header Bento Strip */}
        <div
          className="w-full rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4 border border-surface-container"
          style={{
            background: "linear-gradient(135deg, #ffffff 0%, #eff4ff 60%, #c4e7ff 100%)",
            boxShadow: "0 8px 0 #c4e7ff",
          }}
        >
          <div className="flex flex-col gap-1 max-w-3xl">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="font-headline-lg text-headline-lg text-primary tracking-tight font-bold">
                {title}
              </h1>
              <span className="bg-primary-fixed text-on-primary-fixed font-label-sm text-label-sm px-3 py-1 rounded-full shadow-[0_2px_0_#87cff8] font-bold">
                {totalCount} items
              </span>
            </div>
            <p className="font-body-md text-body-md text-on-surface-variant">
              {slug === "all"
                ? "Browse our complete catalog of certified developmental toys, clothing, and baby gear."
                : `Thoughtfully curated ${category?.name.toLowerCase() || "products"} with safety info and milestone suitability.`}
            </p>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto py-1">
            <div className="flex items-center gap-1 bg-surface-container-lowest px-3 py-1.5 rounded-full text-label-sm text-on-surface shadow-[0_2px_0_#d8e3fb] font-bold">
              <Icon name="verified_user" size={16} className="text-primary" />
              <span>Safety Details Listed</span>
            </div>
            <div className="flex items-center gap-1 bg-surface-container-lowest px-3 py-1.5 rounded-full text-label-sm text-on-surface shadow-[0_2px_0_#d8e3fb] font-bold">
              <Icon name="bolt" size={16} className="text-secondary" />
              <span>Bargain Eligible</span>
            </div>
          </div>
        </div>

        {/* Active Filters & Sorting Bar */}
        <div className="w-full bg-surface-container-lowest rounded-xl p-4 shadow-[0_3px_0_#e7eeff] flex flex-col lg:flex-row lg:items-center justify-between gap-4 border border-surface-container">
          {/* Active Filter Chips */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-label-sm text-label-sm text-outline font-bold uppercase tracking-wider mr-1">
              Active:
            </span>

            {subcategory && (
              <div className="inline-flex items-center gap-1.5 bg-primary-fixed text-on-primary-fixed px-3 py-1 rounded-full text-label-sm font-bold shadow-[0_2px_0_#87cff8]">
                <span>{subcategory}</span>
                <button
                  onClick={() => updateQuery({ subcategory: undefined, page: 1 })}
                  aria-label="Remove subcategory filter"
                  className="hover:text-primary transition-colors flex items-center"
                >
                  <Icon name="close" size={14} />
                </button>
              </div>
            )}

            {maxPrice !== undefined && (
              <div className="inline-flex items-center gap-1.5 bg-primary-fixed text-on-primary-fixed px-3 py-1 rounded-full text-label-sm font-bold shadow-[0_2px_0_#87cff8]">
                <span>Under ₹{maxPrice}</span>
                <button
                  onClick={() => updateQuery({ maxPrice: undefined, page: 1 })}
                  aria-label="Remove price filter"
                  className="hover:text-primary transition-colors flex items-center"
                >
                  <Icon name="close" size={14} />
                </button>
              </div>
            )}

            {inStock && (
              <div className="inline-flex items-center gap-1.5 bg-primary-fixed text-on-primary-fixed px-3 py-1 rounded-full text-label-sm font-bold shadow-[0_2px_0_#87cff8]">
                <span>In Stock Only</span>
                <button
                  onClick={() => updateQuery({ in_stock: undefined, page: 1 })}
                  aria-label="Remove in stock filter"
                  className="hover:text-primary transition-colors flex items-center"
                >
                  <Icon name="close" size={14} />
                </button>
              </div>
            )}

            {minRating !== undefined && (
              <div className="inline-flex items-center gap-1.5 bg-primary-fixed text-on-primary-fixed px-3 py-1 rounded-full text-label-sm font-bold shadow-[0_2px_0_#87cff8]">
                <span>{minRating}★ &amp; Up</span>
                <button
                  onClick={() => updateQuery({ min_rating: undefined, page: 1 })}
                  aria-label="Remove rating filter"
                  className="hover:text-primary transition-colors flex items-center"
                >
                  <Icon name="close" size={14} />
                </button>
              </div>
            )}

            {minDiscount !== undefined && (
              <div className="inline-flex items-center gap-1.5 bg-primary-fixed text-on-primary-fixed px-3 py-1 rounded-full text-label-sm font-bold shadow-[0_2px_0_#87cff8]">
                <span>{minDiscount}%+ OFF</span>
                <button
                  onClick={() => updateQuery({ min_discount: undefined, page: 1 })}
                  aria-label="Remove discount filter"
                  className="hover:text-primary transition-colors flex items-center"
                >
                  <Icon name="close" size={14} />
                </button>
              </div>
            )}

            {ageGroupParam && (
              <div className="inline-flex items-center gap-1.5 bg-primary-fixed text-on-primary-fixed px-3 py-1 rounded-full text-label-sm font-bold shadow-[0_2px_0_#87cff8]">
                <span>Age: {ageGroupParam}</span>
                <button
                  onClick={() => updateQuery({ age_group: undefined, page: 1 })}
                  aria-label="Remove age filter"
                  className="hover:text-primary transition-colors flex items-center"
                >
                  <Icon name="close" size={14} />
                </button>
              </div>
            )}

            {activeFiltersCount > 0 ? (
              <button
                onClick={clearAllFilters}
                className="text-secondary hover:underline font-label-sm text-label-sm font-black ml-1 cursor-pointer"
              >
                Reset All
              </button>
            ) : (
              <span className="font-body-sm text-body-sm text-on-surface-variant">None (All items)</span>
            )}
          </div>

          {/* Sort & Grid Controls */}
          <div className="flex items-center justify-between lg:justify-end gap-3">
            {/* Mobile Filter Button */}
            <button
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden flex items-center gap-1.5 px-3 py-2 rounded-full bg-surface-container-low text-on-surface font-label-sm text-label-sm font-bold shadow-[0_2px_0_#d8e3fb]"
            >
              <Icon name="tune" size={16} className="text-primary" />
              <span>Filters {activeFiltersCount > 0 && `(${activeFiltersCount})`}</span>
            </button>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2">
              <label className="font-label-sm text-label-sm text-outline hidden sm:inline whitespace-nowrap" htmlFor="sortSelect">
                Sort by:
              </label>
              <div className="relative">
                <select
                  id="sortSelect"
                  value={sort}
                  onChange={(e) => updateQuery({ sort: e.target.value, page: 1 })}
                  className="appearance-none bg-surface-container-low text-on-surface font-label-md text-label-md pl-4 pr-8 py-2 rounded-full shadow-[0_2px_0_#d8e3fb] outline-none cursor-pointer focus:ring-2 focus:ring-primary font-bold"
                >
                  <option value="popular">Popularity</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="newest">Newest Arrivals</option>
                  <option value="discount">Top Discounts</option>
                </select>
                <Icon
                  name="expand_more"
                  size={18}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-primary"
                />
              </div>
            </div>

            {/* View Switcher (Desktop) */}
            <div className="hidden sm:flex items-center bg-surface-container-low p-1 rounded-full shadow-[0_2px_0_#d8e3fb]">
              <button
                onClick={() => setGridColumns(3)}
                aria-label="3 columns grid"
                className={`p-1.5 rounded-full transition-all flex items-center justify-center cursor-pointer ${
                  gridColumns === 3
                    ? "btn-primary-action text-white shadow-[0_2px_0_#004965]"
                    : "text-on-surface-variant hover:text-primary"
                }`}
              >
                <Icon name="view_agenda" size={18} />
              </button>
              <button
                onClick={() => setGridColumns(4)}
                aria-label="4 columns grid"
                className={`p-1.5 rounded-full transition-all flex items-center justify-center cursor-pointer ${
                  gridColumns === 4
                    ? "btn-primary-action text-white shadow-[0_2px_0_#004965]"
                    : "text-on-surface-variant hover:text-primary"
                }`}
              >
                <Icon name="grid_view" size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Layout: Sidebar (Left) + Products Grid (Right) */}
        <div className="w-full flex flex-col lg:flex-row gap-6 items-start">
          {/* Desktop Left Filter Sidebar (260px Fixed Width) */}
          <aside
            className="hidden lg:flex w-[260px] flex-shrink-0 rounded-2xl p-4 flex-col gap-5 border border-surface-container shadow-[0_6px_0_#d8e3fb]"
            style={{ backgroundColor: "#eff4ff" }}
          >
            {/* Sidebar Top Header */}
            <div className="flex items-center justify-between pb-2 border-b border-surface-container">
              <div className="flex items-center gap-1.5 text-on-surface font-headline-sm text-headline-sm font-bold">
                <Icon name="tune" size={18} className="text-primary" />
                <span>Filters</span>
              </div>
              {activeFiltersCount > 0 && (
                <button
                  onClick={clearAllFilters}
                  className="font-label-sm text-label-sm text-secondary hover:underline font-extrabold cursor-pointer"
                >
                  Clear All
                </button>
              )}
            </div>

            {/* Filter: Availability */}
            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-on-surface font-bold">In Stock Only</span>
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => updateQuery({ in_stock: e.target.checked ? true : undefined, page: 1 })}
                className="w-5 h-5 rounded text-primary accent-primary cursor-pointer"
              />
            </div>

            {/* Filter: Subcategories */}
            {category && category.subcategories && category.subcategories.length > 0 && (
              <div className="flex flex-col gap-2 pt-2 border-t border-surface-container">
                <h3 className="font-headline-sm text-[15px] text-on-surface font-bold">Subcategories</h3>
                <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto pr-1 text-sm text-on-surface font-body-sm">
                  {category.subcategories.map((sub) => (
                    <label key={sub} className="flex items-center justify-between cursor-pointer group">
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={subcategory === sub}
                          onChange={(e) =>
                            updateQuery({
                              subcategory: e.target.checked ? sub : undefined,
                              page: 1,
                            })
                          }
                          className="w-4 h-4 rounded text-primary accent-primary cursor-pointer"
                        />
                        <span className="group-hover:text-primary transition-colors text-xs font-bold leading-tight">
                          {sub}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Filter: Price Bands */}
            <div className="flex flex-col gap-2 pt-2 border-t border-surface-container">
              <h3 className="font-headline-sm text-[15px] text-on-surface font-bold">Price Range</h3>
              <div className="flex flex-col gap-1 text-xs font-bold">
                {[499, 999, 1499, 2499].map((amt) => (
                  <button
                    key={amt}
                    onClick={() => updateQuery({ max_price: maxPrice === amt ? undefined : amt, page: 1 })}
                    className={`text-left py-1 px-2 rounded-lg transition-colors ${
                      maxPrice === amt
                        ? "bg-primary text-white font-black"
                        : "text-on-surface hover:bg-surface-container"
                    }`}
                  >
                    Under ₹{amt}
                  </button>
                ))}
              </div>
            </div>

            {/* Filter: Customer Rating */}
            <div className="flex flex-col gap-2 pt-2 border-t border-surface-container">
              <h3 className="font-headline-sm text-[15px] text-on-surface font-bold">Minimum Rating</h3>
              <div className="flex flex-col gap-1 text-xs font-bold">
                {[4, 3].map((stars) => (
                  <button
                    key={stars}
                    onClick={() => updateQuery({ min_rating: minRating === stars ? undefined : stars, page: 1 })}
                    className={`text-left py-1 px-2 rounded-lg transition-colors flex items-center gap-1 ${
                      minRating === stars
                        ? "bg-primary text-white font-black"
                        : "text-on-surface hover:bg-surface-container"
                    }`}
                  >
                    <span>⭐ {stars} Stars &amp; Above</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Filter: Discount */}
            <div className="flex flex-col gap-2 pt-2 border-t border-surface-container">
              <h3 className="font-headline-sm text-[15px] text-on-surface font-bold">Discounts</h3>
              <div className="flex flex-col gap-1 text-xs font-bold">
                {[15, 25].map((disc) => (
                  <button
                    key={disc}
                    onClick={() => updateQuery({ min_discount: minDiscount === disc ? undefined : disc, page: 1 })}
                    className={`text-left py-1 px-2 rounded-lg transition-colors ${
                      minDiscount === disc
                        ? "bg-primary text-white font-black"
                        : "text-on-surface hover:bg-surface-container"
                    }`}
                  >
                    {disc}% Off or more
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Products Grid Content Area */}
          <div className="flex-1 w-full">
            {loading ? (
              <div
                className={`grid grid-cols-2 ${
                  gridColumns === 3 ? "md:grid-cols-3" : "md:grid-cols-3 xl:grid-cols-4"
                } gap-4 sm:gap-6`}
              >
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} variant="card" />
                ))}
              </div>
            ) : categoryNotFound ? (
              <EmptyState
                iconName="category"
                title="Category Not Found"
                description={`We couldn't find the category "${slug}" in our catalog.`}
                actionText="Explore All Categories"
                actionHref="/category/all"
              />
            ) : products.length > 0 ? (
              <div className="flex flex-col gap-6">
                <div
                  className={`grid grid-cols-2 ${
                    gridColumns === 3 ? "md:grid-cols-3" : "md:grid-cols-3 xl:grid-cols-4"
                  } gap-4 sm:gap-6`}
                >
                  {products.map((p, idx) => (
                    <ProductCard key={p.id} product={p} index={idx} />
                  ))}
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="mt-8 flex items-center justify-between border-t border-surface-container pt-4">
                    <button
                      onClick={() => updateQuery({ page: Math.max(1, page - 1) })}
                      disabled={page <= 1}
                      className="px-4 py-2 rounded-full bg-surface-container-low text-on-surface font-label-sm text-label-sm font-bold shadow-[0_2px_0_#d8e3fb] disabled:opacity-40 cursor-pointer"
                    >
                      ← Previous
                    </button>

                    <span className="font-label-sm text-label-sm text-on-surface-variant font-bold">
                      Page {page} of {totalPages}
                    </span>

                    <button
                      onClick={() => updateQuery({ page: Math.min(totalPages, page + 1) })}
                      disabled={page >= totalPages}
                      className="px-4 py-2 rounded-full bg-surface-container-low text-on-surface font-label-sm text-label-sm font-bold shadow-[0_2px_0_#d8e3fb] disabled:opacity-40 cursor-pointer"
                    >
                      Next →
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <EmptyState
                iconName="search_off"
                title="No Products Found"
                description="We couldn't find any products matching your selected criteria."
                actionText="Clear Filters"
                actionHref={`/category/${slug}`}
              />
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Bottom Sheet Overlay */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex justify-end flex-col lg:hidden">
          <div className="w-full bg-surface-container-lowest rounded-t-3xl p-6 max-h-[85vh] overflow-y-auto flex flex-col gap-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-surface-container pb-3">
              <div className="flex items-center gap-2">
                <Icon name="tune" size={20} className="text-primary" />
                <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">Filter Products</h3>
              </div>
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="p-1 rounded-full text-on-surface-variant"
              >
                <Icon name="close" size={22} />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-label-md text-label-md text-on-surface font-bold">In Stock Only</span>
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => updateQuery({ in_stock: e.target.checked ? true : undefined, page: 1 })}
                className="w-5 h-5 rounded text-primary accent-primary"
              />
            </div>

            {category && category.subcategories && category.subcategories.length > 0 && (
              <div className="flex flex-col gap-2">
                <h4 className="font-headline-sm text-[15px] font-bold text-on-surface">Subcategories</h4>
                <div className="flex flex-wrap gap-2">
                  {category.subcategories.map((sub) => (
                    <button
                      key={sub}
                      onClick={() =>
                        updateQuery({
                          subcategory: subcategory === sub ? undefined : sub,
                          page: 1,
                        })
                      }
                      className={`px-3 py-1.5 rounded-full font-label-sm text-label-sm font-bold transition-all ${
                        subcategory === sub
                          ? "btn-primary-action text-white"
                          : "bg-surface-container text-on-surface"
                      }`}
                    >
                      {sub}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-3 pt-4 border-t border-surface-container">
              <button
                onClick={() => {
                  clearAllFilters();
                  setMobileFilterOpen(false);
                }}
                className="flex-1 py-3 rounded-full bg-surface-container text-on-surface font-label-md text-label-md font-bold"
              >
                Clear All
              </button>
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="flex-1 py-3 rounded-full btn-primary-action text-white font-label-md text-label-md font-bold shadow-[0_3px_0_#004965]"
              >
                Show Results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = use(params);

  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-8">
          <Skeleton variant="card" />
        </div>
      }
    >
      <CategoryContent slug={slug} />
    </Suspense>
  );
}
