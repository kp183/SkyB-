"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { api } from "@/lib/api";
import Icon from "@/components/Icon";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState(1);
  const [ageGroup, setAgeGroup] = useState("0-3m");
  const [size, setSize] = useState("0-3M");
  const [price, setPrice] = useState(799);
  const [minPrice, setMinPrice] = useState(550);
  const [maxPrice, setMaxPrice] = useState(799);
  const [stockQty, setStockQty] = useState(20);
  const [imageUrl, setImageUrl] = useState("/stitch/rocket-shuttle.png");
  const [safetyScore, setSafetyScore] = useState<"Good" | "Medium" | "Low">("Good");
  const [safetySummary, setSafetySummary] = useState("Material and age details on every product.");
  const [safetyTagsText, setSafetyTagsText] = useState("Child Safe, Non-Toxic");

  // AI Growth Advisor & Modal AI Tools state
  const [growthInsights, setGrowthInsights] = useState<any[]>([]);
  const [showGrowthAdvisor, setShowGrowthAdvisor] = useState(true);
  const [isAdvisorCollapsed, setIsAdvisorCollapsed] = useState(false);
  const [isAutofilling, setIsAutofilling] = useState(false);
  const [floorRationale, setFloorRationale] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoOptions, setPhotoOptions] = useState<
    { id: string | number; label: string; caption?: string; image_url: string }[]
  >([]);

  async function loadProducts() {
    setLoading(true);
    try {
      const [prods, growthRes] = await Promise.all([
        api.getProducts({ sort: "newest", limit: 50 }),
        api.getAdminGrowthInsights().catch(() => ({ insights: [] })),
      ]);
      setProducts(prods || []);
      setGrowthInsights(growthRes?.insights || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  const [formError, setFormError] = useState<string | null>(null);

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || name.trim().length < 3) {
      setFormError("Product name must be at least 3 characters.");
      return;
    }
    if (price <= 0) {
      setFormError("Price must be greater than 0.");
      return;
    }
    if (minPrice <= 0) {
      setFormError("Minimum bargain floor price must be greater than 0.");
      return;
    }
    if (minPrice > price) {
      setFormError("Minimum bargain price cannot exceed the original price.");
      return;
    }
    if (stockQty < 0) {
      setFormError("Stock quantity cannot be negative.");
      return;
    }

    setFormError(null);
    const parsedTags = safetyTagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      name: name.trim(),
      description: description.trim(),
      category_id: categoryId,
      age_group: ageGroup.trim(),
      size: size ? size.trim() : null,
      price,
      min_price: minPrice,
      max_price: maxPrice >= price ? maxPrice : price,
      stock_qty: stockQty,
      image_url: imageUrl,
      safety_score: safetyScore,
      safety_summary: safetySummary.trim(),
      safety_tags: parsedTags.length > 0 ? parsedTags : ["Non-Toxic"],
    };

    try {
      if (editingId) {
        await api.updateProduct(editingId, payload);
      } else {
        await api.createProduct(payload);
      }
      setShowAddModal(false);
      setEditingId(null);
      setName("");
      setDescription("");
      loadProducts();
    } catch (err: any) {
      setFormError(err.message || "Failed to save product");
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setName("");
    setDescription("");
    setCategoryId(1);
    setAgeGroup("0-3m");
    setSize("0-3M");
    setPrice(799);
    setMinPrice(550);
    setMaxPrice(799);
    setStockQty(20);
    setImageUrl("/images/products/clothing_1.jpg");
    setSafetyScore("Good");
    setSafetySummary("Material and age details on every product.");
    setSafetyTagsText("Child Safe, Non-Toxic");
    setFloorRationale(null);
    setPhotoOptions([]);
    setFormError(null);
    setShowAddModal(true);
  };

  const handleAiAutofill = async () => {
    if (!name.trim() || name.trim().length < 2) {
      setFormError("Enter a Product Name first to run AI Auto-Fill.");
      return;
    }
    setFormError(null);
    setIsAutofilling(true);
    try {
      const res = await api.getAdminProductAutofill({
        product_name: name.trim(),
        age_group: ageGroup.trim() || "0-3m",
        price: Number(price) > 0 ? Number(price) : 799,
      });
      setDescription(res.description);
      setMinPrice(res.recommended_min_floor);
      setFloorRationale(res.floor_rationale);
      setSafetyScore(res.safety_score);
      setSafetyTagsText((res.safety_tags || []).join(", "));
      setSafetySummary(res.safety_summary);
    } catch (err: any) {
      setFormError(err?.message || "Failed to auto-fill with AI.");
    } finally {
      setIsAutofilling(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setIsUploadingPhoto(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Failed to read photo file"));
        reader.readAsDataURL(file);
      });
      const uploaded = await api.uploadAdminProductImage({
        content_type: file.type || "image/jpeg",
        image_base64: base64,
      });
      const origUrl = uploaded.original_url;
      setImageUrl(origUrl);
      setPhotoOptions([
        { id: "orig", label: "Original Upload", caption: "Uploaded seller photo", image_url: origUrl },
      ]);

      const studio = await api.getAdminImageSuggestions({
        original_url: origUrl,
        product_name: name.trim(),
        description: description.trim(),
      });
      setPhotoOptions([
        { id: "orig", label: "Original Upload", caption: "Uploaded seller photo", image_url: origUrl },
        ...(studio.suggestions || []).map((s) => ({
          id: s.id,
          label: s.style_name,
          caption: s.caption,
          image_url: s.image_url,
        })),
      ]);
    } catch (err: any) {
      setFormError(err?.message || "Photo upload failed.");
    } finally {
      setIsUploadingPhoto(false);
      if (e.target) e.target.value = "";
    }
  };

  const openEditModal = (p: any) => {
    setEditingId(p.id);
    setName(p.name || "");
    setDescription(p.description || "");
    setCategoryId(p.category_id || 1);
    setAgeGroup(p.age_group || "0-3m");
    setSize(p.size || "");
    setPrice(Number(p.price || 0));
    setMinPrice(Number(p.min_price || 0));
    setMaxPrice(Number(p.max_price || p.price || 0));
    setStockQty(Number(p.stock_qty || 0));
    setImageUrl(p.image_url || "/stitch/rocket-shuttle.png");
    setSafetyScore(p.safety_score || "Good");
    setSafetySummary(p.safety_summary || "");
    setSafetyTagsText(Array.isArray(p.safety_tags) ? p.safety_tags.join(", ") : "Child Safe, Non-Toxic");
    setFormError(null);
    setShowAddModal(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this product?")) return;
    try {
      await api.deleteProduct(id);
      loadProducts();
    } catch (err: any) {
      alert(err.message || "Failed to delete");
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <Link
        href="/admin/dashboard"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-low text-on-surface hover:bg-surface-container font-label-md text-label-md shadow-[0_2px_0_#bdc8d1] transition-all"
      >
        <Icon name="arrow_back" size={18} />
        <span>Back to Admin Dashboard</span>
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface">
            Catalog &amp; Bargain Floor Boundaries
          </h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Set catalog offerings and strict minimum price thresholds protected from bot negotiation
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-full bg-[#00668a] text-white px-5 py-2.5 text-sm sm:text-base font-bold shadow-[0_3px_0_#004965] hover:brightness-105 transition-all cursor-pointer whitespace-nowrap"
        >
          <Icon name="add" size={18} />
          <span>Add Product</span>
        </button>
      </div>

      {/* AI Growth & Sales Advisor Strip */}
      {showGrowthAdvisor && growthInsights.length > 0 && (
        <div
          id="ai-growth-advisor"
          className="rounded-2xl bg-surface-container-lowest p-4 sm:p-5 shadow-[0_6px_0_#c4e7ff] border border-[#c4e7ff] space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#e1a800] text-white shadow-[0_2px_0_#795900]">
                <Icon name="auto_awesome" size={18} />
              </span>
              <div>
                <h2 className="font-bold text-on-surface text-base sm:text-lg">
                  AI Growth &amp; Sales Advisor
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Live stock, SkyBot floor &amp; milestone campaign recommendations
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsAdvisorCollapsed((prev) => !prev)}
                className="px-3 py-1 rounded-full bg-surface-container text-xs font-bold text-on-surface hover:bg-surface-container-high cursor-pointer"
              >
                {isAdvisorCollapsed ? "Expand" : "Collapse"}
              </button>
              <button
                type="button"
                onClick={() => setShowGrowthAdvisor(false)}
                aria-label="Dismiss AI Growth Advisor"
                className="p-1 text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <Icon name="close" size={18} />
              </button>
            </div>
          </div>

          {!isAdvisorCollapsed && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {growthInsights.map((card, idx) => (
                <div
                  key={card.id || idx}
                  className="rounded-xl bg-surface-container-low p-3.5 border border-surface-container flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-[#00668a]">{card.title}</span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#ffdea0] text-[#795900]">
                        {card.metric}
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      {card.action}
                    </p>
                  </div>
                  <Link
                    href={card.cta_href || "/admin/coupons"}
                    className={`inline-flex items-center justify-center gap-1 text-xs font-bold px-3 py-1.5 rounded-full w-fit transition-all ${card.cta_href === "/admin/coupons"
                      ? "bg-[#fe7488] text-white shadow-[0_2px_0_#730425]"
                      : "bg-[#00668a] text-white shadow-[0_2px_0_#004965]"
                      }`}
                  >
                    <span>{card.cta_label || "Take Action"}</span>
                    <Icon name="arrow_forward" size={14} />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center font-body-md text-body-md text-on-surface-variant animate-pulse">
          Loading catalog...
        </div>
      ) : (
        <div id="inventory-table" className="overflow-x-auto rounded-2xl bg-surface-container-lowest shadow-[0_8px_0_#bdc8d1] border border-surface-container-high">
          <table className="w-full text-left font-body-sm text-body-sm">
            <thead className="border-b border-surface-container-high bg-surface-container-low font-label-sm text-label-sm font-bold uppercase tracking-wider text-on-surface-variant">
              <tr>
                <th className="p-4">Product</th>
                <th className="p-4">Age / Size</th>
                <th className="p-4">Listed Price</th>
                <th className="p-4">Bargain Floor (Min)</th>
                <th className="p-4">Stock</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-surface-container-low/50 transition-colors">
                  <td className="p-4 flex items-center gap-3">
                    <div className="h-12 w-12 rounded-lg bg-surface-container-low p-1 flex items-center justify-center shrink-0">
                      <Image
                        src={p.image_url || "/images/products/clothing_1.jpg"}
                        alt={p.name || "Product image"}
                        width={44}
                        height={44}
                        unoptimized
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div>
                      <p className="font-headline-md text-headline-md text-on-surface">{p.name}</p>
                      <p className="font-label-sm text-[11px] text-on-surface-variant truncate max-w-xs">
                        {p.description}
                      </p>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className="font-bold text-on-surface">{p.age_group}</span>
                    {p.size && (
                      <span className="block font-label-sm text-[11px] text-on-surface-variant">
                        Size: {p.size}
                      </span>
                    )}
                  </td>
                  <td className="p-4 font-bold text-primary text-base">₹{p.price.toFixed(2)}</td>
                  <td className="p-4">
                    <span className="font-bold text-secondary bg-secondary-fixed px-2.5 py-0.5 rounded-full text-xs shadow-[0_1px_0_#fe7488]">
                      ₹{p.min_price.toFixed(2)}
                    </span>
                  </td>
                  <td className="p-4 font-bold text-on-surface">{p.stock_qty}</td>
                  <td className="p-4 text-right whitespace-nowrap">
                    <button
                      onClick={() => openEditModal(p)}
                      className="p-2 text-primary hover:bg-primary-fixed/40 rounded-full transition-colors cursor-pointer mr-1"
                      title="Edit product"
                    >
                      <Icon name="edit" size={20} />
                    </button>
                    <button
                      onClick={() => handleDelete(p.id)}
                      className="p-2 text-secondary hover:bg-secondary-fixed/50 rounded-full transition-colors cursor-pointer"
                      title="Delete product"
                    >
                      <Icon name="delete" size={20} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl bg-surface-container-lowest p-6 shadow-[0_12px_32px_rgba(0,102,138,0.2)] border-2 border-primary-container space-y-4 my-8">
            <h2 className="text-xl sm:text-2xl font-bold text-on-surface">
              {editingId ? "Edit Product" : "Add New Product"}
            </h2>
            {formError && (
              <div className="rounded-xl bg-error-container p-2.5 text-on-error-container text-body-sm shadow-[0_2px_0_#ffdad6] flex items-center gap-2">
                <Icon name="error" size={18} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            <form onSubmit={handleCreateProduct} className="space-y-3 font-body-sm text-body-sm max-h-[75vh] overflow-y-auto pr-1">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-bold text-on-surface">Product Name</label>
                  <button
                    type="button"
                    onClick={handleAiAutofill}
                    disabled={isAutofilling}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e1a800] text-white text-xs font-bold shadow-[0_3px_0_#795900] active:translate-y-[1px] active:shadow-[0_1px_0_#795900] transition-all cursor-pointer disabled:opacity-60"
                  >
                    <Icon name="auto_awesome" size={14} />
                    <span>{isAutofilling ? "Generating..." : "✨ Auto-Fill Listing & Bargain Floor with AI"}</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="e.g. Organic Cotton Starry Romper"
                  className="mt-1 w-full rounded-full border border-surface-container-high px-4 py-2 focus:border-primary focus:outline-none bg-surface-container-low shadow-[0_2px_0_#bdc8d1]"
                />
              </div>

              {/* Product Photo Upload + 4-Card AI Studio Selector */}
              <div className="rounded-xl bg-surface-container-low p-3 border border-surface-container-high space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-bold text-on-surface text-xs">
                    Product Photo &amp; AI Studio Variations
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#00668a] text-white text-xs font-bold shadow-[0_2px_0_#004965] cursor-pointer hover:brightness-105">
                    <Icon name="upload" size={14} />
                    <span>{isUploadingPhoto ? "Creating Studio Shots..." : "Upload Photo"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {photoOptions.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {photoOptions.map((opt) => {
                      const selected = imageUrl === opt.image_url;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setImageUrl(opt.image_url)}
                          title={opt.caption || opt.label}
                          className={`rounded-xl p-1.5 text-left border-2 transition-all cursor-pointer bg-white ${selected
                            ? "border-[#00668a] shadow-[0_3px_0_#004965]"
                            : "border-surface-container hover:border-primary/50"
                            }`}
                        >
                          <div className="aspect-square w-full rounded-lg overflow-hidden bg-surface-container-low mb-1">
                            <img
                              src={opt.image_url}
                              alt={opt.label}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <span className="block text-[10px] font-bold text-on-surface truncate">
                            {opt.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[11px] text-on-surface-variant">
                    Upload a JPEG, PNG, or WEBP photo to preview the original + 3 AI studio backdrops.
                  </p>
                )}
              </div>

              <div>
                <label className="font-bold text-on-surface">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  className="mt-1 w-full rounded-xl border border-surface-container-high p-3 focus:border-primary focus:outline-none bg-surface-container-low shadow-[0_2px_0_#bdc8d1]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-on-surface">Age Group</label>
                  <input
                    type="text"
                    value={ageGroup}
                    onChange={(e) => setAgeGroup(e.target.value)}
                    required
                    placeholder="e.g. 0-3m, 1-2y"
                    className="mt-1 w-full rounded-full border border-surface-container-high px-4 py-2 focus:border-primary focus:outline-none bg-surface-container-low shadow-[0_2px_0_#bdc8d1]"
                  />
                </div>
                <div>
                  <label className="font-bold text-on-surface">Size (Optional)</label>
                  <input
                    type="text"
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                    placeholder="e.g. 0-3M, S, M"
                    className="mt-1 w-full rounded-full border border-surface-container-high px-4 py-2 focus:border-primary focus:outline-none bg-surface-container-low shadow-[0_2px_0_#bdc8d1]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="font-bold text-on-surface">Price (₹)</label>
                  <input
                    type="number"
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    required
                    className="mt-1 w-full rounded-full border border-surface-container-high px-3 py-2 focus:border-primary focus:outline-none bg-surface-container-low shadow-[0_2px_0_#bdc8d1]"
                  />
                </div>
                <div>
                  <label className="font-bold text-on-surface">Max Price (₹)</label>
                  <input
                    type="number"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    required
                    className="mt-1 w-full rounded-full border border-surface-container-high px-3 py-2 focus:border-primary focus:outline-none bg-surface-container-low shadow-[0_2px_0_#bdc8d1]"
                  />
                </div>
                <div>
                  <label className="font-bold text-on-surface" title={floorRationale || "Used by the Bargain Bot, hidden from customers"}>
                    Min Floor (₹)
                  </label>
                  <input
                    type="number"
                    value={minPrice}
                    onChange={(e) => setMinPrice(Number(e.target.value))}
                    required
                    className="mt-1 w-full rounded-full border border-surface-container-high px-3 py-2 focus:border-primary focus:outline-none bg-surface-container-low shadow-[0_2px_0_#bdc8d1]"
                  />
                </div>
                <div>
                  <label className="font-bold text-on-surface">Stock Qty</label>
                  <input
                    type="number"
                    value={stockQty}
                    onChange={(e) => setStockQty(Number(e.target.value))}
                    required
                    className="mt-1 w-full rounded-full border border-surface-container-high px-3 py-2 focus:border-primary focus:outline-none bg-surface-container-low shadow-[0_2px_0_#bdc8d1]"
                  />
                </div>
              </div>
              <p className="text-[11px] text-outline">
                {floorRationale || "Note: Min Floor & Max Price are used by the Bargain Bot and hidden from customers."}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="font-bold text-on-surface">Safety Score</label>
                  <select
                    value={safetyScore}
                    onChange={(e) => setSafetyScore(e.target.value as any)}
                    className="mt-1 w-full rounded-full border border-surface-container-high px-3 py-2 bg-surface-container-low"
                  >
                    <option value="Good">Good (Non-Toxic Child Safe)</option>
                    <option value="Medium">Medium (Mild Caution)</option>
                    <option value="Low">Low (Parental Caution)</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-on-surface">Safety Tags (comma-separated)</label>
                  <input
                    type="text"
                    value={safetyTagsText}
                    onChange={(e) => setSafetyTagsText(e.target.value)}
                    placeholder="Non-Toxic, Organic Cotton"
                    className="mt-1 w-full rounded-full border border-surface-container-high px-3 py-2 bg-surface-container-low"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-on-surface">Safety Summary</label>
                <input
                  type="text"
                  value={safetySummary}
                  onChange={(e) => setSafetySummary(e.target.value)}
                  placeholder="Material and age details on every product."
                  className="mt-1 w-full rounded-full border border-surface-container-high px-4 py-2 bg-surface-container-low"
                />
              </div>

              <div className="pt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingId(null);
                  }}
                  className="flex-1 rounded-full bg-surface-container py-2.5 font-headline-md text-headline-md text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-full bg-[#00668a] text-white py-2.5 font-headline-md text-headline-md shadow-[0_3px_0_#004965] hover:brightness-105 transition-all cursor-pointer"
                >
                  {editingId ? "Save Changes" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
